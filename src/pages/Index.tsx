import { useSeo } from "../hooks/use-seo";

import React from 'react';
import AppLayout from '@/components/AppLayout';
import { AppProvider } from '@/contexts/AppContext';

const Index: React.FC = () => {
  useSeo({
    title: "Best Lawyers in El Paso, TX | El Paso's Best Lawyers",
    description: "Find El Paso lawyers, compare legal professionals, explore local legal resources, and make informed decisions about your legal needs.",
    path: "/",
    robots: "index, follow, max-image-preview:large",
  });
  return (
    <AppProvider>
      <AppLayout />
    </AppProvider>
  );
};

export default Index;


