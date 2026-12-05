"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api-client";
import {
  authService,
  loginSchema,
  type LoginFormValues,
} from "@/services/auth.service";

export function SignInForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const {
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const validationMessage =
    errors.email?.message ?? errors.password?.message ?? null;
  const displayError = serverError ?? validationMessage;

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await authService.login(values);
      router.replace("/dashboard");
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError("Unable to sign in right now. Please try again.");
      }
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-unit-4"
      >
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs text-text">Work email</FormLabel>
              <div className="relative flex items-center">
                <Mail
                  className="pointer-events-none absolute left-unit-3 size-4 text-text-3"
                  aria-hidden="true"
                />
                <FormControl>
                  <Input
                    type="email"
                    placeholder="name@acme.com"
                    autoComplete="username"
                    className="pl-unit-8"
                    {...field}
                  />
                </FormControl>
              </div>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs text-text">Password</FormLabel>
              <div className="relative flex items-center">
                <Lock
                  className="pointer-events-none absolute left-unit-3 size-4 text-text-3"
                  aria-hidden="true"
                />
                <FormControl>
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="pl-unit-8 pr-unit-8"
                    {...field}
                  />
                </FormControl>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-unit-1 text-text-2 hover:text-text"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </Button>
              </div>
            </FormItem>
          )}
        />

        {displayError && (
          <div
            role="alert"
            className="flex items-center gap-unit-2 rounded-inner border border-orange/30 bg-orange/14 p-unit-3 text-xs text-orange-ink dark:text-orange"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{displayError}</span>
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="w-full"
        >
          <span>{isSubmitting ? "Signing in..." : "Sign in to workspace"}</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </form>
    </Form>
  );
}
