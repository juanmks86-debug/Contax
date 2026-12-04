// IndexedDB Helper for Contax React PWA
const DB_NAME = 'ContaxDB';
const DB_VERSION = 1;

export function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('sectores')) {
        db.createObjectStore('sectores', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('productos')) {
        db.createObjectStore('productos', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('ventas')) {
        db.createObjectStore('ventas', { keyPath: 'id' });
      }
    };
  });
}

export function dbGetAll(storeName) {
  return openDB().then((db) => {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  });
}

export function dbPut(storeName, data) {
  return openDB().then((db) => {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      
      // If it's an array, we overwrite the whole store to keep in sync
      if (Array.isArray(data)) {
        store.clear();
        data.forEach((item) => store.put(item));
      } else {
        store.put(data);
      }

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  });
}


/**
 * Registra una venta y descuenta el stock dentro de una única transacción.
 * Si cualquiera de las dos escrituras falla, IndexedDB revierte ambas.
 */
export function dbConfirmSale(prodId, qty) {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const quantity = Number(qty);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      db.close();
      resolve(false);
      return;
    }

    let result = null;
    let validationFailed = false;
    const transaction = db.transaction(['productos', 'ventas'], 'readwrite');
    const productsStore = transaction.objectStore('productos');
    const salesStore = transaction.objectStore('ventas');
    const productRequest = productsStore.get(prodId);

    productRequest.onsuccess = () => {
      const product = productRequest.result;
      const currentQty = Number(product?.qty);

      if (!product || !Number.isFinite(currentQty) || currentQty < quantity) {
        validationFailed = true;
        transaction.abort();
        return;
      }

      const cost = Number(product.cost) || 0;
      const margin = Number(product.margin) || 0;
      const saleUnit = Number(product.saleManual) > 0
        ? Number(product.saleManual)
        : cost * (1 + margin / 100);

      if (!Number.isFinite(saleUnit) || saleUnit < 0) {
        validationFailed = true;
        transaction.abort();
        return;
      }

      const profitUnit = saleUnit - cost;
      const updatedProd = {
        ...product,
        qty: parseFloat((currentQty - quantity).toFixed(2))
      };
      const newSale = {
        id: `sale-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
        prodId: product.id,
        prodName: product.name,
        prodSku: product.sku || '',
        catId: product.catId,
        qty: quantity,
        unit: product.unit || 'uds',
        saleUnit,
        profitUnit,
        total: parseFloat((saleUnit * quantity).toFixed(2)),
        totalProfit: parseFloat((profitUnit * quantity).toFixed(2)),
        fecha: Date.now()
      };

      result = { updatedProd, newSale };
      productsStore.put(updatedProd);
      salesStore.add(newSale);
    };

    transaction.oncomplete = () => {
      db.close();
      resolve(result);
    };
    transaction.onabort = () => {
      db.close();
      if (validationFailed) resolve(false);
      else reject(transaction.error || new Error('No se pudo completar la venta.'));
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error || new Error('Error al guardar la venta.'));
    };
  }));
}

export function dbClearAll() {
  return openDB().then((db) => {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['sectores', 'productos', 'ventas'], 'readwrite');
      transaction.objectStore('sectores').clear();
      transaction.objectStore('productos').clear();
      transaction.objectStore('ventas').clear();
      
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  });
}
