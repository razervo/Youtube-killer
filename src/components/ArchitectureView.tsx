import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    title: 'Save this project to GitHub',
    detail: 'Use the GitHub option in AI Studio from your phone browser to send Tubebify into a private GitHub repository.',
  },
  {
    number: '02',
    title: 'Tap Run workflow on GitHub',
    detail: 'Open your repo in the GitHub mobile app or browser, go to Actions → Build & Release Tubebify APKs, and tap Run workflow. GitHub builds the APK in the cloud for free—no computer needed.',
  },
  {
    number: '03',
    title: 'Download & install on Android',
    detail: 'When the build finishes, tap the Tubebify release artifact, unzip it on your phone, and install Tubebify-v1.0.0-universal.apk (or arm64-v8a for a smaller download).',
  },
];

const OPTIONAL_SECRETS = [
  { name: 'RELEASE_KEYSTORE_BASE64', role: 'Permanent signing key (optional for testing)' },
  { name: 'RELEASE_STORE_PASSWORD', role: 'Keystore password' },
  { name: 'RELEASE_KEY_ALIAS', role: 'Key alias' },
  { name: 'RELEASE_KEY_PASSWORD', role: 'Key password' },
];

export function ArchitectureView() {
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <div className="max-w-2xl space-y-6">
      <div className="divide-y divide-[#E4DDD0] dark:divide-[#27272E] rounded-2xl border border-[#E4DDD0] dark:border-[#27272E] bg-white dark:bg-[#111114]">
        {STEPS.map((step) => (
          <div key={step.number} className="flex gap-4 p-5">
            <span className="font-mono text-xs font-semibold text-[#9A7432] dark:text-[#D4AF6A] tabular-nums pt-0.5 shrink-0">
              {step.number}
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-[#141311] dark:text-[#F4F3EF]">
                {step.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#69645A] dark:text-[#9C9A93]">
                {step.detail}
              </p>
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs leading-relaxed text-[#69645A] dark:text-[#9C9A93]">
        No keystore setup is needed to get a working, installable APK. Without custom secrets, the cloud build automatically signs the compact release APK so it installs right away on your phone.
      </p>

      <div className="overflow-hidden rounded-2xl border border-[#E4DDD0] dark:border-[#27272E] bg-white dark:bg-[#111114]">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-sm font-medium text-[#141311] dark:text-[#F4F3EF] cursor-pointer"
        >
          <span>Advanced: Permanent updates &amp; custom signing</span>
          {showAdvanced ? (
            <ChevronDown className="h-4 w-4 text-[#69645A] dark:text-[#9C9A93]" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[#69645A] dark:text-[#9C9A93]" />
          )}
        </button>

        {showAdvanced && (
          <div className="border-t border-[#E4DDD0] dark:border-[#27272E] p-5 space-y-4 text-xs text-[#69645A] dark:text-[#9C9A93]">
            <p className="leading-relaxed">
              For long-term public sharing with seamless in-place updates, add these secrets under <strong>GitHub → Settings → Secrets and variables → Actions</strong>:
            </p>
            <div className="divide-y divide-[#E4DDD0] dark:divide-[#27272E] rounded-xl border border-[#E4DDD0] dark:border-[#27272E]">
              {OPTIONAL_SECRETS.map((s) => (
                <div key={s.name} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-3.5 py-2.5">
                  <span className="font-mono text-[11px] text-[#141311] dark:text-[#D4AF6A]">{s.name}</span>
                  <span>{s.role}</span>
                </div>
              ))}
            </div>
            <p className="leading-relaxed">
              To share freely without Google Play, upload the unzipped release bundle (<span className="font-mono">index.html</span>, <span className="font-mono">update.json</span>, and <span className="font-mono">apks/</span>) to Cloudflare Pages, Netlify Drop, or any HTTPS host.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
