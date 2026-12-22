import { describe, expect, it } from "vitest";
import { sessionCookieOptions } from "@/lib/supabase/cookie-options";

describe("cookies da sessão", () => {
  it("num site em https são só enviadas por https e não seguem pedidos de outros sites", () => {
    expect(sessionCookieOptions("https://ccdm.pt")).toEqual({
      path: "/",
      sameSite: "lax",
      secure: true,
    });
  });

  it("em desenvolvimento (http://localhost) não exigem https", () => {
    expect(sessionCookieOptions("http://localhost:3000")).toMatchObject({ secure: false });
    expect(sessionCookieOptions(undefined)).toMatchObject({ secure: false, sameSite: "lax" });
  });
});
