import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import AcceptInviteClient from "./accept-client";

export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) redirect("/team");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/team/accept?token=${token}`)}`);
  }

  return <AcceptInviteClient token={token} />;
}
