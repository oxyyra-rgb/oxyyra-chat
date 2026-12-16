"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

type AuthPasswordInputProps = {
  name: string;
  placeholder: string;
  autoComplete: string;
  minLength?: number;
  signupAccountField?: boolean;
};

export default function AuthPasswordInput({
  name,
  placeholder,
  autoComplete,
  minLength,
  signupAccountField = false,
}: AuthPasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="password-field">
      <input
        name={name}
        type={isVisible ? "text" : "password"}
        placeholder={placeholder}
        autoComplete={autoComplete}
        minLength={minLength}
        data-signup-account={signupAccountField ? "" : undefined}
        required
      />
      <button
        className="password-toggle"
        type="button"
        aria-label={isVisible ? "Hide password" : "Show password"}
        aria-pressed={isVisible}
        onClick={() => setIsVisible((visible) => !visible)}
      >
        {isVisible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}
