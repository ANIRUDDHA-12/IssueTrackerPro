"use client";

import type { Profile } from "@/lib/board";

export default function AssigneeDropdown({
  value,
  profiles,
  onChange,
}: {
  value: string | null;
  profiles: Profile[];
  onChange: (assigneeId: string | null) => void;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 font-semibold">
      Assigned to
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        className="h-11 cursor-pointer rounded-lg border border-[#6B858C] bg-white px-2.5 font-normal"
      >
        <option value="">No one</option>
        {profiles.map((profile) => (
          <option key={profile.id} value={profile.id}>
            {profile.email}
          </option>
        ))}
      </select>
    </label>
  );
}
