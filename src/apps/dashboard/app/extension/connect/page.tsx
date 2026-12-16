import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import ExtensionConnectClient from "./extension-connect-client";

export default async function ExtensionConnectPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/extension/connect");
  }

  return <ExtensionConnectClient email={user.email ?? "your Oxyyra account"} />;
}
