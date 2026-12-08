import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  buildDirectoryApiQueryString,
  buildDirectorySearchParams,
  computeTotalPayAndMix,
  computeUsdEquivalent,
  DEFAULT_DIRECTORY_QUERY,
  employeeFormSchema,
  employeesService,
  parseDirectoryQueryFromSearchParams,
  toEmployeePayload,
  type EmployeeFormValues,
} from "./employees.service";

const mockApiFetch = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
}));

describe("employees.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const validValues: EmployeeFormValues = {
    employeeCode: " ACM-8842 ",
    fullName: " Clara Lindqvist ",
    email: " Clara@Acme.com ",
    jobTitle: " Senior Designer ",
    departmentId: "dept-1",
    orgLevelId: "ol-1",
    jobGroupId: "jg-1",
    locationId: "loc-1",
    joinedAt: "2026-12-15",
    currencyCode: "eur",
    basePay: 72000,
    bonus: 8000,
    allowances: 5000,
  };

  describe("employeeFormSchema", () => {
    it("accepts valid form values and normalizes currencyCode", () => {
      const parsed = employeeFormSchema.safeParse(validValues);
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.currencyCode).toBe("EUR");
      }
    });

    it("rejects negative salary amounts and invalid email", () => {
      expect(
        employeeFormSchema.safeParse({ ...validValues, basePay: -1 }).success
      ).toBe(false);
      expect(
        employeeFormSchema.safeParse({ ...validValues, bonus: -10 }).success
      ).toBe(false);
      expect(
        employeeFormSchema.safeParse({ ...validValues, allowances: -5 }).success
      ).toBe(false);
      expect(
        employeeFormSchema.safeParse({ ...validValues, email: "bad-email" })
          .success
      ).toBe(false);
    });
  });

  describe("pure helpers", () => {
    it("computes totalPay and percentage mix accurately", () => {
      expect(computeTotalPayAndMix(80000, 10000, 10000)).toEqual({
        totalPay: 100000,
        basePct: 80,
        bonusPct: 10,
        allowancesPct: 10,
      });
      expect(computeTotalPayAndMix(0, 0, 0)).toEqual({
        totalPay: 0,
        basePct: 0,
        bonusPct: 0,
        allowancesPct: 0,
      });
    });

    it("computes USD equivalent using fixed exchange rate", () => {
      expect(computeUsdEquivalent(92000, 0.92)).toBe(100000);
      expect(computeUsdEquivalent(835000, 83.5)).toBe(10000);
      expect(computeUsdEquivalent(50000, 0)).toBe(0);
    });

    it("maps form values to trimmed API payload", () => {
      expect(toEmployeePayload(validValues)).toMatchObject({
        employeeCode: "ACM-8842",
        fullName: "Clara Lindqvist",
        email: "clara@acme.com",
        jobTitle: "Senior Designer",
        currencyCode: "EUR",
      });
    });
  });

  describe("API methods", () => {
    it("calls list, getById, create, update, and markAsLeft endpoints", async () => {
      mockApiFetch.mockResolvedValue({ employees: [], employee: { id: "e1" } });

      await employeesService.list();
      expect(mockApiFetch).toHaveBeenLastCalledWith("/employees", {
        method: "GET",
      });

      await employeesService.getById("e1");
      expect(mockApiFetch).toHaveBeenLastCalledWith("/employees/e1", {
        method: "GET",
      });

      await employeesService.create(validValues);
      expect(mockApiFetch).toHaveBeenLastCalledWith(
        "/employees",
        expect.objectContaining({ method: "POST" })
      );

      await employeesService.update("e1", validValues);
      expect(mockApiFetch).toHaveBeenLastCalledWith(
        "/employees/e1",
        expect.objectContaining({ method: "PATCH" })
      );

      await employeesService.markAsLeft("e1");
      expect(mockApiFetch).toHaveBeenLastCalledWith("/employees/e1", {
        method: "DELETE",
      });

      await employeesService.listDirectory({
        ...DEFAULT_DIRECTORY_QUERY,
        search: "elena",
        country: "Germany",
        band: "below",
        page: 2,
        pageSize: 50,
      });
      expect(mockApiFetch).toHaveBeenLastCalledWith(
        "/employees?search=elena&country=Germany&status=ACTIVE&band=BELOW&sortBy=createdAt&sortOrder=desc&page=2&pageSize=50",
        expect.objectContaining({ method: "GET" })
      );
    });
  });

  describe("directory URL query helpers", () => {
    it("parses defaults and sanitizes invalid searchParams", () => {
      expect(parseDirectoryQueryFromSearchParams({})).toEqual(
        DEFAULT_DIRECTORY_QUERY
      );

      expect(
        parseDirectoryQueryFromSearchParams({
          search: "  rohan  ",
          country: "Germany",
          band: "BELOW",
          status: "all",
          sortBy: "salary",
          page: "3",
          pageSize: "50",
        })
      ).toEqual({
        search: "rohan",
        country: "Germany",
        department: "",
        level: "",
        status: "all",
        band: "below",
        sortBy: "salary",
        sortOrder: "asc",
        page: 3,
        pageSize: 50,
      });

      expect(
        parseDirectoryQueryFromSearchParams({
          band: "invalid",
          page: "-5",
          pageSize: "999",
        })
      ).toEqual(DEFAULT_DIRECTORY_QUERY);
    });

    it("serializes only non-default URL search params and full API query strings", () => {
      expect(buildDirectorySearchParams(DEFAULT_DIRECTORY_QUERY).toString()).toBe(
        ""
      );

      const custom = {
        ...DEFAULT_DIRECTORY_QUERY,
        country: "Germany",
        band: "below" as const,
        page: 2,
      };
      expect(buildDirectorySearchParams(custom).toString()).toBe(
        "country=Germany&band=below&page=2"
      );
      expect(buildDirectoryApiQueryString(custom)).toBe(
        "?country=Germany&status=ACTIVE&band=BELOW&sortBy=createdAt&sortOrder=desc&page=2&pageSize=25"
      );
    });
  });
});
