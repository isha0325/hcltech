"use client";

import React from "react";
import { ChevronDown, CheckCircle2 } from "lucide-react";
import {
  DOCUMENT_CATEGORIES,
  type DocumentCategoryId,
} from "@/types/document";
import { Badge } from "@/components/ui/badge";

interface CategorySelectorProps {
  value: DocumentCategoryId | "";
  onChange: (value: DocumentCategoryId) => void;
  disabled?: boolean;
}

export function CategorySelector({
  value,
  onChange,
  disabled = false,
}: CategorySelectorProps) {
  const selectedCategory = DOCUMENT_CATEGORIES.find((c) => c.id === value);

  return (
    <div className="space-y-3">
      <div>
        <label
          htmlFor="document-category"
          className="block text-sm font-medium text-slate-900"
        >
          Document Category <span className="text-red-500">*</span>
        </label>
        <p className="mt-0.5 text-xs text-slate-500">
          Select the exact category you are submitting so AI &amp; rule checks match the right requirements.
        </p>
      </div>

      <div className="relative">
        <select
          id="document-category"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value as DocumentCategoryId)}
          className="w-full appearance-none rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm font-medium text-slate-900 shadow-xs transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-100"
        >
          <option value="" disabled>
            -- Choose a document category --
          </option>
          {DOCUMENT_CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>

      {selectedCategory && (
        <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-3.5">
          <p className="text-xs font-medium text-indigo-950">
            {selectedCategory.description}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {selectedCategory.requiredHints.map((hint) => (
              <Badge
                key={hint}
                variant="outline"
                className="border-indigo-200 bg-white text-[11px] font-medium text-indigo-700"
              >
                <CheckCircle2 className="h-3 w-3 text-indigo-500" />
                {hint}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

