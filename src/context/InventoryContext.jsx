import React, { createContext, useState, useEffect } from 'react';
import { dbGetAll, dbPut, dbClearAll, dbConfirmSale } from '../utils/db';
import { DEMO_SECTORES, DEMO_PRODUCTOS, getDemoVentas } from '../utils/demoData';

export const InventoryContext = createContext();

const DEFAULT_CONFIG = {
  businessName: 'Contax',
  currency: '$',
  logo: '💼',
  businessType: null, // se define en el registro/onboarding local
  customFields: [], // campos propios que el usuario agrega, ej: [{key,label,type}]
  pinEnabled: false,
  pin: '',
  pinQuestion: '',
  pinAnswer: '',
  theme: 'system' // 'system' | 'light' | 'dark'
};

export const InventoryProvider = ({ children }) => {
  const [cats, setCats] = useState([]);
  const [prods, setProds] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [loading, setLoading] = useState(true);

  // Load initial data from IndexedDB & LocalStorage
  useEffect(() => {
    async function loadData() {
      try {
        const [loadedCats, loadedProds, loadedVentas] = await Promise.all([
          dbGetAll('sectores'),
          dbGetAll('productos'),
          dbGetAll('ventas')
        ]);
        
        setCats(loadedCats);
        setProds(loadedProds);
        setVentas(loadedVentas);
        
        const storedConfig = localStorage.getItem('contax_config');
        if (storedConfig) {
          setConfig({ ...DEFAULT_CONFIG, ...JSON.parse(storedConfig) });
        }

      } catch (e) {
        console.error('Error al cargar IndexedDB:', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();

    // Listen to network status
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Apply theme preference (system/light/dark) to the document root
  useEffect(() => {
    const theme = config.theme || 'system';
    if (theme === 'system') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }, [config.theme]);

  // Sync state to IndexedDB helpers
  const syncCats = async (newCats) => {
    setCats(newCats);
    await dbPut('sectores', newCats);
  };

  const syncProds = async (newProds) => {
    setProds(newProds);
    await dbPut('productos', newProds);
  };

  const syncVentas = async (newVentas) => {
    setVentas(newVentas);
    await dbPut('ventas', newVentas);
  };

  // ----------------------------------------------------
  // BUSINESS ACTIONS
  // ----------------------------------------------------

  const saveSector = async (sector) => {
    let newCats;
    if (sector.id) {
      newCats = cats.map(c => c.id === sector.id ? sector : c);
    } else {
      const newSector = { ...sector, id: 'cat-' + Date.now().toString(36) };
      newCats = [...cats, newSector];
    }
    await syncCats(newCats);
  };

  const delSector = async (id) => {
    const newCats = cats.filter(c => c.id !== id);
    const newProds = prods.filter(p => p.catId !== id);
    await syncCats(newCats);
    await syncProds(newProds);
  };

  const saveProd = async (prod) => {
    let newProds;
    if (prod.id) {
      newProds = prods.map(p => p.id === prod.id ? prod : p);
    } else {
      const newProd = { ...prod, id: 'prod-' + Date.now().toString(36) };
      newProds = [...prods, newProd];
    }
    await syncProds(newProds);
  };

  const delProd = async (id) => {
    const newProds = prods.filter(p => p.id !== id);
    await syncProds(newProds);
  };

  // Helper to send low stock notification
  const triggerNotification = (prod, cat) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      const emoji = cat?.icon || '⚠️';
      try {
        new Notification(`Stock bajo en ${cat?.name || 'Inventario'}`, {
          body: `El producto "${prod.name}" bajó a ${prod.qty} ${prod.unit || 'uds'} (Mínimo: ${prod.minQty})`,
          icon: '/icons/icon-192.png'
        });
      } catch (err) {
        console.warn('Fallo al disparar notificación nativa:', err);
      }
    }
  };

  const confirmarVenta = async (prodId, qty) => {
    const quantity = Number(qty);
    if (!Number.isFinite(quantity) || quantity <= 0) return false;

    try {
      // Stock y registro de venta se confirman juntos en IndexedDB.
      const result = await dbConfirmSale(prodId, quantity);
      if (!result) return false;

      setProds((current) => current.map((p) =>
        p.id === prodId ? result.updatedProd : p
      ));
      setVentas((current) => [...current, result.newSale]);

      if (result.updatedProd.qty <= result.updatedProd.minQty) {
        const cat = cats.find((c) => c.id === result.updatedProd.catId);
        triggerNotification(result.updatedProd, cat);
      }

      return true;
    } catch (error) {
      console.error('Error al confirmar la venta:', error);
      return false;
    }
  };

  const updateConfig = (newConfig) => {
    // Acepta actualizaciones parciales sin borrar preferencias existentes.
    setConfig((current) => {
      const mergedConfig = { ...DEFAULT_CONFIG, ...current, ...newConfig };
      localStorage.setItem('contax_config', JSON.stringify(mergedConfig));
      return mergedConfig;
    });
  };

  const loadDemoData = async () => {
    setLoading(true);
    try {
      await syncCats(DEMO_SECTORES);
      await syncProds(DEMO_PRODUCTOS);
      const demoVentas = getDemoVentas();
      await syncVentas(demoVentas);
      
      const newConfig = {
        ...DEFAULT_CONFIG,
        businessName: 'MiniMarket Demo',
        currency: '
      updateConfig(newConfig);
    } catch (e) {
      console.error('Error loading demo data:', e);
    } finally {
      setLoading(false);
    }
  };

  const clearAllData = async () => {
    setLoading(true);
    try {
      await dbClearAll();
      setCats([]);
      setProds([]);
      setVentas([]);
      setConfig(DEFAULT_CONFIG);
      localStorage.removeItem('contax_config');
    } catch (e) {
      console.error('Error clearing data:', e);
    } finally {
      setLoading(false);
    }
  };

  // Backup & Restore
  const exportJSON = () => {
    const dataStr = JSON.stringify({
      version: '1.0.0',
      cats,
      prods,
      ventas,
      config
    }, null, 2);
    
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `contax_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const importJSON = async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const data = JSON.parse(e.target.result);
          if (data.cats && data.prods && data.ventas) {
            await syncCats(data.cats);
            await syncProds(data.prods);
            await syncVentas(data.ventas);
            if (data.config) {
              updateConfig(data.config);
            }
            resolve(true);
          } else {
            reject(new Error('Formato de copia de seguridad inválido.'));
          }
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Error al leer el archivo.'));
      reader.readAsText(file);
    });
  };

  return (
    <InventoryContext.Provider value={{
      cats,
      prods,
      ventas,
      config,
      isOnline,
      loading,
      saveSector,
      delSector,
      saveProd,
      delProd,
      confirmarVenta,
      updateConfig,
      loadDemoData,
      clearAllData,
      exportJSON,
      importJSON
    }}>
      {children}
    </InventoryContext.Provider>
  );
};
,
        logo: '🏪',
        businessType: 'supermercadito'
      };
      updateConfig(newConfig);
    } catch (e) {
      console.error('Error loading demo data:', e);
    } finally {
      setLoading(false);
    }
  };

  const clearAllData = async () => {
    setLoading(true);
    try {
      await dbClearAll();
      setCats([]);
      setProds([]);
      setVentas([]);
      setConfig(DEFAULT_CONFIG);
      localStorage.removeItem('contax_config');
    } catch (e) {
      console.error('Error clearing data:', e);
    } finally {
      setLoading(false);
    }
  };

  // Backup & Restore
  const exportJSON = () => {
    const dataStr = JSON.stringify({
      version: '1.0.0',
      cats,
      prods,
      ventas,
      config
    }, null, 2);
    
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `contax_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const importJSON = async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const data = JSON.parse(e.target.result);
          if (data.cats && data.prods && data.ventas) {
            await syncCats(data.cats);
            await syncProds(data.prods);
            await syncVentas(data.ventas);
            if (data.config) {
              updateConfig(data.config);
            }
            resolve(true);
          } else {
            reject(new Error('Formato de copia de seguridad inválido.'));
          }
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Error al leer el archivo.'));
      reader.readAsText(file);
    });
  };

  return (
    <InventoryContext.Provider value={{
      cats,
      prods,
      ventas,
      config,
      isOnline,
      loading,
      saveSector,
      delSector,
      saveProd,
      delProd,
      confirmarVenta,
      updateConfig,
      loadDemoData,
      clearAllData,
      exportJSON,
      importJSON
    }}>
      {children}
    </InventoryContext.Provider>
  );
};
