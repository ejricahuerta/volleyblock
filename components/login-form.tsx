"use client";

import { useActionState } from "react";
import {
  signInWithNameAndCode,
  type SignInState,
} from "@/app/actions/auth";

type LoginFormProps = {
  initialName?: string;
  initialError?: string | null;
};

const initialState: SignInState = {};

export function LoginForm({
  initialName = "",
  initialError = null,
}: LoginFormProps) {
  const [state, action, pending] = useActionState(
    signInWithNameAndCode,
    initialState,
  );

  const nameValue = state.name ?? initialName;
  const nameError = state.nameError;
  const codeError = state.codeError;
  const formError = state.error ?? initialError;

  return (
    <form className="login-form" action={action} noValidate>
      {formError ? <p className="login-form__error">{formError}</p> : null}

      <div className="field">
        <label htmlFor="login-name">Name</label>
        <input
          id="login-name"
          name="name"
          type="text"
          autoComplete="username"
          autoFocus
          required
          defaultValue={nameValue}
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? "login-name-error" : undefined}
          disabled={pending}
        />
        {nameError ? (
          <p id="login-name-error" className="field__error">
            {nameError}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="login-code">Code</label>
        <input
          id="login-code"
          name="code"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(codeError)}
          aria-describedby={codeError ? "login-code-error" : undefined}
          disabled={pending}
        />
        {codeError ? (
          <p id="login-code-error" className="field__error">
            {codeError}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        className="btn btn-primary btn-block"
        disabled={pending}
      >
        {pending ? "Entering…" : "Enter"}
      </button>
    </form>
  );
}
