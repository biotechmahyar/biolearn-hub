import { GenovaLabGame } from "@/components/genova-lab/GenovaLabGame";

/**
 * GENOVA LAB — standalone game page.
 * It deliberately does not use PublicLayout: the game has its own app shell,
 * rail navigation and visual language (like the Virtual Lab workspace).
 */
export default function GenovaLab() {
  return <GenovaLabGame />;
}
