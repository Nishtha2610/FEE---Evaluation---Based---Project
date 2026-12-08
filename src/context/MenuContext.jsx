import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import { BASE_MENU_ITEMS, FULL_200_MENU_ITEMS, INITIAL_CATEGORIES } from '../data/menuData';

/**
 * MenuContext
 * React Context API provider for dynamic Menu Dataset management.
 * Provides access to the 200 distinct dishes, 9-item base dataset,
 * categories, active dataset count toggle (9 vs 200 items for audit),
 * and architecture mode switcher (naive vs optimized).
 */
const MenuContext = createContext();

export function MenuProvider({ children }) {
  const [itemCount, setItemCount] = useState(198); // 198 items default (6 top + 192 bottom = exact 4-col rows)
  const [renderMode, setRenderMode] = useState('naive'); // 'naive' vs 'optimized'

  // Preload unique menu images gently after initial paint to avoid main-thread/network lag
  useEffect(() => {
    const timer = setTimeout(() => {
      const uniqueUrls = Array.from(new Set(FULL_200_MENU_ITEMS.map((i) => i.image).filter(Boolean)));
      uniqueUrls.forEach((src, i) => {
        setTimeout(() => {
          const img = new Image();
          img.src = src;
        }, i * 35);
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  // Memoized dataset selection adhering to itemCount toggle
  const currentDataset = useMemo(() => {
    return itemCount >= 198 ? FULL_200_MENU_ITEMS : BASE_MENU_ITEMS;
  }, [itemCount]);

  const value = {
    currentDataset,
    baseItems: BASE_MENU_ITEMS,
    full200Items: FULL_200_MENU_ITEMS,
    categories: INITIAL_CATEGORIES,
    itemCount,
    setItemCount,
    renderMode,
    setRenderMode
  };

  return (
    <MenuContext.Provider value={value}>
      {children}
    </MenuContext.Provider>
  );
}

export function useMenu() {
  const context = useContext(MenuContext);
  if (!context) {
    throw new Error('useMenu must be used within a MenuProvider');
  }
  return context;
}

export default MenuContext;
