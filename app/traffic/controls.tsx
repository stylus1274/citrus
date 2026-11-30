"use client";

import { useState, type FormEvent } from "react";
import styles from "./traffic.module.css";

export function LoginForm() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/traffic/login/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.message || "Please try again.");
        return;
      }
      window.location.assign("/traffic/");
    } catch {
      setMessage("We could not sign you in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.loginForm} onSubmit={submit}>
      <label htmlFor="traffic-email">Your email</label>
      <input id="traffic-email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
      <label htmlFor="traffic-password">Password</label>
      <input id="traffic-password" name="password" type="password" autoComplete="current-password" required />
      <button type="submit" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
      {message && <p role="alert">{message}</p>}
    </form>
  );
}

export function LogoutButton() {
  async function logout() {
    await fetch("/api/traffic/logout/", { method: "POST" });
    window.location.href = "/traffic/";
  }
  return <button className={styles.logout} type="button" onClick={logout}>Sign out</button>;
}
