import { signOut } from "@/lib/auth/actions";

export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut}>
      <button type="submit" className={className ?? "text-sm underline underline-offset-4"}>
        Sair
      </button>
    </form>
  );
}
