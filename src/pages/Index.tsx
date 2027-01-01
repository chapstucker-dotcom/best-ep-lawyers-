import { useSeo } from "../hooks/use-seo";

import React from 'react';
import AppLayout from '@/components/AppLayout';
import { AppProvider } from '@/contexts/AppContext';

const Index: React.FC = () => {
  useSeo({
    title: "El Paso Lawyers & Legal Resources | El Paso's Best Lawyers",
    description: "Find and compare El Paso, TX lawyers by practice area. Explore English and Spanish legal information, attorney profiles and local community resources.",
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


