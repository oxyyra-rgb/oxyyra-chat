import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";

export default async function TrainingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/training");

  redirect("/settings");
}
