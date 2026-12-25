import { getSessionUser } from "@/lib/auth/server";

export async function GET() {
  const session = await getSessionUser();

  if (session.status === "ok") {
    return Response.json({
      user: session.user,
      abilities: session.abilities,
    });
  }

  if (session.status === "unavailable") {
    return Response.json(
      { error: "Session could not be verified right now." },
      { status: 502 },
    );
  }

  return Response.json({ error: "Not authenticated." }, { status: 401 });
}
