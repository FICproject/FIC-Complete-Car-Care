import React from 'react';
import EmergencyAssistanceSection from '../components/EmergencyAssistanceSection';

export default function EmergencyAssistancePage() {
  return (
    <div className="bg-[#F5F5F5] min-h-screen py-10">
      <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-14 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">
            Emergency Roadside Assistance
          </h1>
          <p className="text-sm text-[#666666] mt-1">
            Select an emergency service below to submit a roadside assistance request or track your existing requests.
          </p>
        </div>

        <EmergencyAssistanceSection standalone />
      </div>
    </div>
  );
}
