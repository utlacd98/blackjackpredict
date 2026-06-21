import { RulesForm } from "@/components/settings/RulesForm";
import { VisionDemo } from "@/components/settings/VisionDemo";

export default function SettingsPage() {
  return (
    <div className="space-y-5">
      <RulesForm />
      <VisionDemo />
    </div>
  );
}
