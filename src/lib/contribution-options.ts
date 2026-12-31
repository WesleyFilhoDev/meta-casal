import "server-only";
import { todayIso } from "./dates";
import { getSpace } from "./space";

export async function getContributionOptions() {
  const { user, space } = await getSpace();
  return {
    members: space.members.map((member) => ({ id: member.id, name: member.name ?? member.email })),
    currentUserId: user.id,
    today: todayIso(),
  };
}
