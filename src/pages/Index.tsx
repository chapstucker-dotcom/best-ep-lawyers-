import { useSeo } from "../hooks/use-seo";

import React from 'react';
import AppLayout from '@/components/AppLayout';
import { AppProvider } from '@/contexts/AppContext';

const Index: React.FC = () => {
  useSeo({
    title: "Best Lawyers in El Paso, TX | El Paso's Best Lawyers",
    description: "Compare lawyers and law firms in El Paso, Texas by practice area. Explore local attorney profiles, legal education, media and community resources.",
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


