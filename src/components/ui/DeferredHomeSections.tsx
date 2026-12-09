"use client";

import next_dynamic from "next/dynamic";
import React from "react";
import ElectricityPriceSkeleton from "@/components/layout/ElectricityPriceSkeleton";

const SupportSection = next_dynamic(() => import("@/components/ui/SupportSection"), {
  ssr: false,
});

const DonationCard = next_dynamic(() => import("@/components/ui/DonationCard"), {
  ssr: false,
  loading: () => <div className="border rounded-[2rem] min-h-[380px]" style={{ background: 'var(--color-section-muted)', borderColor: 'var(--color-border)' }} />
});

const UrgencyBar = next_dynamic(() => import("@/components/ui/UrgencyBar"), {
  ssr: true, // Enable SSR for the bar itself, fetch happens on client
  loading: () => <ElectricityPriceSkeleton />
});

export function DeferredSupportSection() {
  return <SupportSection />;
}

export function DeferredDonationCard() {
  return <DonationCard />;
}

export function DeferredUrgencyBar() {
  return <UrgencyBar />;
}
