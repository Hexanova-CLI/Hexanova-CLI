'use client';

import { Tabs as TabsPrimitive } from 'radix-ui';

/* Triggers are styled where they are used: step pills in one section, folder tabs in another. */
const Tabs = TabsPrimitive.Root;
const TabsList = TabsPrimitive.List;
const TabsTrigger = TabsPrimitive.Trigger;
const TabsContent = TabsPrimitive.Content;

export { Tabs, TabsList, TabsTrigger, TabsContent };
