"use client";

import { LISTS } from "@/lib/board";

export default function StatusDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (status: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 font-semibold">
      List
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 cursor-pointer rounded-lg border border-[#6B858C] bg-white px-2.5 font-normal"
      >
        {LISTS.map((list) => (
          <option key={list.id} value={list.id}>
            {list.name}
          </option>
        ))}
      </select>
    </label>
  );
}
