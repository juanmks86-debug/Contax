import React, { useContext, useState, useEffect } from 'react';
import { InventoryContext } from '../context/InventoryContext';
import { RUBROS } from '../utils/businessTypes';
import { Settings, ShieldAlert, Database, FileUp, FileDown, RefreshCw, Trash2, Heart, Tag, Plus, X, Lock, Sun, Moon, Monitor } from 'lucide-react';

export default function Config({ onExit }) {
  const { 
    config, 
    updateConfig, 
    loadDemoData, 
    clearAllData, 
    exportJSON, 
    importJSON 
  } = useContext(InventoryContext);

  const [businessName, setBusinessName] = useState(config.businessName);
  const [logo, setLogo] = useState(config.logo);
  const [currency, setCurrency] = useState(config.currency);
  const [businessType, setBusinessType] = useState(config.businessType || '');
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState(false);

  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState('text');

  // Seguridad (PIN)
  const [pinStep, setPinStep] = useState(null); // null | 'setup'
  const [pinValue, setPinValue] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinQuestion, setPinQuestion] = useState(config.pinQuestion || '');
  const [pinAnswer, setPinAnswer] = useState('');

  useEffect(() => {
    setBusinessName(config.businessName);
    setLogo(config.logo);
    setCurrency(config.currency);
    setBusinessType(config.businessType || '');
  }, [config]);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!businessName.trim()) {
      alert('Por favor ingresa un nombre para tu negocio.');
      return;
    }
    if (!businessType) {
      alert('Por favor selecciona el rubro de tu negocio.');
      return;
    }
    updateConfig({
      businessName: businessName.trim(),
      logo: logo.trim() || '💼',
      currency: currency.trim() || '$',
      businessType
    });
    alert('¡Perfil del negocio actualizado con éxito!');
  };

  const handleAddCustomField = (e) => {
    e.preventDefault();
    const label = newFieldLabel.trim();
    if (!label) {
      alert('Ingresá un nombre para el campo.');
      return;
    }
    const key = 'custom_' + label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') + '_' + Date.now().toString(36).slice(-4);
    const customFields = [...(config.customFields || []), { key, label, type: newFieldType }];
    updateConfig({ ...config, customFields });
    setNewFieldLabel('');
    setNewFieldType('text');
  };

  const handleRemoveCustomField = (key) => {
    if (!window.confirm('¿Eliminar este campo personalizado? Los productos que ya lo tenían cargado no se van a borrar, pero el campo dejará de mostrarse.')) return;
    const customFields = (config.customFields || []).filter((f) => f.key !== key);
    updateConfig({ ...config, customFields });
  };

  const startPinSetup = () => {
    setPinValue('');
    setPinConfirm('');
    setPinQuestion(config.pinQuestion || '');
    setPinAnswer('');
    setPinStep('setup');
  };

  const handleSavePin = (e) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinValue)) {
      alert('El PIN debe ser de 4 números.');
      return;
    }
    if (pinValue !== pinConfirm) {
      alert('Los PIN no coinciden.');
      return;
    }
    if (!pinQuestion.trim() || !pinAnswer.trim()) {
      alert('Completá la pregunta y la respuesta de seguridad, para poder recuperar el PIN si te lo olvidás.');
      return;
    }
    updateConfig({
      ...config,
      pinEnabled: true,
      pin: pinValue,
      pinQuestion: pinQuestion.trim(),
      pinAnswer: pinAnswer.trim()
    });
    setPinStep(null);
    alert('PIN activado con éxito. Volverás a la pantalla de acceso.');
    if (onExit) onExit();
  };

  const handleDisablePin = () => {
    if (!window.confirm('¿Desactivar el PIN? Cualquiera que abra la app en este dispositivo va a poder entrar sin pedir nada.')) return;
    updateConfig({ ...config, pinEnabled: false, pin: '', pinQuestion: '', pinAnswer: '' });
  };

  const handleThemeChange = (theme) => {
    updateConfig({ ...config, theme });
  };

  const handleImportFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImportError('');
    setImportSuccess(false);

    try {
      const result = await importJSON(file);
      if (result) {
        setImportSuccess(true);
        alert('Copia de seguridad restaurada correctamente. La página se actualizará.');
        window.location.reload();
      }
    } catch (err) {
      setImportError(err.message || 'Error al importar el archivo de respaldo.');
    }
  };

  const handleLoadDemo = async () => {
    if (window.confirm('¿Deseas cargar los datos de demostración? Esto reemplazará tus datos actuales.')) {
      await loadDemoData();
      alert('Datos de prueba cargados con éxito. ¡Explora los gráficos y notificaciones!');
      window.location.reload();
    }
  };

  const handleClearData = async () => {
    if (window.confirm('⚠ ATENCIÓN: ¿Estás seguro de que deseas vaciar por completo la base de datos? Esta acción eliminará permanentemente todos tus sectores, productos e historial de ventas, y NO se puede deshacer.')) {
      if (window.confirm('¿Confirmas que deseas borrar TODO?')) {
        await clearAllData();
        alert('Base de datos vaciada por completo.');
        window.location.reload();
      }
    }
  };

  return (
    <div>
      <h1 className="page-title">Configuración del Sistema</h1>
      <p className="page-subtitle">Personaliza tu perfil, gestiona copias de seguridad o carga datos demo.</p>

      <div className="config-grid">
        {/* PROFILE SECTION */}
        <div className="card config-card">
          <h2 className="config-card-title">
            <Settings size={18} />
            Perfil de Negocio
          </h2>
          
          <form onSubmit={handleSaveProfile}>
            <div className="form-field">
              <label>Nombre del Negocio</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Ej: Kiosco Don Carlos"
                maxLength={30}
              />
            </div>

            <div className="form-field">
              <label>Rubro del Negocio</label>
              <select value={businessType} onChange={(e) => setBusinessType(e.target.value)}>
                <option value="" disabled>Seleccioná una opción</option>
                {RUBROS.map((r) => (
                  <option key={r.id} value={r.id}>{r.icon} {r.label}</option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-field">
                <label>Emoji de Logo</label>
                <input
                  type="text"
                  value={logo}
                  onChange={(e) => setLogo(e.target.value)}
                  placeholder="Ej: 🏪, 🥛"
                  maxLength={4}
                />
              </div>

              <div className="form-field">
                <label>Símbolo de Moneda</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  <option value="$">$ (Pesos / Dólares)</option>
                  <option value="€">€ (Euros)</option>
                  <option value="£">£ (Libras)</option>
                  <option value="S/.">S/. (Soles)</option>
                  <option value="Bs.">Bs. (Bolívares)</option>
                  <option value="CLP">CLP (Pesos Chilenos)</option>
                  <option value="MXN">MXN (Pesos Mexicanos)</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }}>
              Guardar Perfil
            </button>
          </form>
        </div>

        {/* APPEARANCE SECTION */}
        <div className="card config-card">
          <h2 className="config-card-title">
            <Sun size={18} />
            Apariencia
          </h2>
          <p className="config-card-desc">Elegí cómo se ve la app en este dispositivo.</p>

          <div className="theme-options">
            <button
              type="button"
              className={`theme-option ${(config.theme || 'system') === 'system' ? 'active' : ''}`}
              onClick={() => handleThemeChange('system')}
            >
              <Monitor size={18} />
              Automático
            </button>
            <button
              type="button"
              className={`theme-option ${config.theme === 'light' ? 'active' : ''}`}
              onClick={() => handleThemeChange('light')}
            >
              <Sun size={18} />
              Claro
            </button>
            <button
              type="button"
              className={`theme-option ${config.theme === 'dark' ? 'active' : ''}`}
              onClick={() => handleThemeChange('dark')}
            >
              <Moon size={18} />
              Oscuro
            </button>
          </div>
        </div>

        {/* SECURITY / PIN SECTION */}
        <div className="card config-card">
          <h2 className="config-card-title">
            <Lock size={18} />
            Seguridad
          </h2>
          <p className="config-card-desc">
            Protegé la app con un PIN de 4 números para que no cualquiera que agarre el dispositivo pueda entrar.
          </p>

          {pinStep === 'setup' ? (
            <form onSubmit={handleSavePin} style={{ marginTop: '14px' }}>
              <div className="form-row">
                <div className="form-field">
                  <label>PIN (4 números)</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={pinValue}
                    onChange={(e) => setPinValue(e.target.value.replace(/\D/g, ''))}
                    autoFocus
                  />
                </div>
                <div className="form-field">
                  <label>Repetir PIN</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={pinConfirm}
                    onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
              </div>
              <div className="form-field">
                <label>Pregunta de seguridad (para recuperar el PIN)</label>
                <input
                  type="text"
                  value={pinQuestion}
                  onChange={(e) => setPinQuestion(e.target.value)}
                  placeholder="Ej: ¿Nombre de mi primer local?"
                  maxLength={60}
                />
              </div>
              <div className="form-field">
                <label>Respuesta</label>
                <input
                  type="text"
                  value={pinAnswer}
                  onChange={(e) => setPinAnswer(e.target.value)}
                  placeholder="Tu respuesta"
                  maxLength={60}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" className="btn" style={{ flex: 1 }} onClick={() => setPinStep(null)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Guardar PIN</button>
              </div>
            </form>
          ) : config.pinEnabled ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '14px' }}>
              <div className="pin-status-badge">PIN activado</div>
              <button className="btn" style={{ width: '100%' }} onClick={startPinSetup}>Cambiar PIN</button>
              <button className="btn" style={{ width: '100%' }} onClick={handleDisablePin}>Desactivar PIN</button>
            </div>
          ) : (
            <div style={{ marginTop: '14px' }}>
              <p className="config-card-desc">Para cerrar sesión y volver a esta pantalla de acceso, primero necesitás crear un PIN de 4 números.</p>
              <button className="btn btn-primary" style={{ width: '100%' }} onClick={startPinSetup}>
                <Lock size={16} />
                Configurar PIN para cerrar sesión
              </button>
            </div>
          )}
          <button type="button" className="btn btn-danger" style={{ width: '100%', marginTop: '12px' }} onClick={config.pinEnabled ? onExit : startPinSetup}>
            <Lock size={16} />
            Cerrar sesión
          </button>
        </div>

        {/* CUSTOM PRODUCT FIELDS SECTION */}
        <div className="card config-card">
          <h2 className="config-card-title">
            <Tag size={18} />
            Campos Propios de Producto
          </h2>
          <p className="config-card-desc">
            Además de los campos de tu rubro, podés agregar tus propios campos para el formulario de productos (ej: "Proveedor", "Ubicación en depósito").
          </p>

          {(config.customFields || []).length > 0 && (
            <div className="custom-fields-list">
              {config.customFields.map((f) => (
                <div key={f.key} className="custom-field-chip">
                  <span>{f.label} <em>({f.type === 'number' ? 'número' : 'texto'})</em></span>
                  <button type="button" onClick={() => handleRemoveCustomField(f.key)} title="Eliminar campo">
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddCustomField} style={{ marginTop: '14px' }}>
            <div className="form-row">
              <div className="form-field">
                <label>Nombre del campo</label>
                <input
                  type="text"
                  value={newFieldLabel}
                  onChange={(e) => setNewFieldLabel(e.target.value)}
                  placeholder="Ej: Proveedor"
                  maxLength={25}
                />
              </div>
              <div className="form-field">
                <label>Tipo</label>
                <select value={newFieldType} onChange={(e) => setNewFieldType(e.target.value)}>
                  <option value="text">Texto</option>
                  <option value="number">Número</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn" style={{ width: '100%' }}>
              <Plus size={16} />
              Agregar Campo
            </button>
          </form>
        </div>

        {/* BACKUP SECTION */}
        <div className="card config-card">
          <h2 className="config-card-title">
            <Database size={18} />
            Copias de Seguridad (JSON)
          </h2>
          <p className="config-card-desc">
            Dado que los datos se almacenan en tu dispositivo, descarga un respaldo para no perder tu información si limpias la caché.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
            <button className="btn btn-success" onClick={exportJSON} style={{ width: '100%' }}>
              <FileDown size={16} />
              Exportar Respaldo (.json)
            </button>

            <div className="file-import-wrapper">
              <label className="btn" style={{ width: '100%', cursor: 'pointer' }}>
                <FileUp size={16} />
                Importar Respaldo
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportFile}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            {importError && (
              <div style={{ fontSize: '12px', color: 'var(--red-text)', background: 'var(--red-bg)', padding: '8px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--red)' }}>
                {importError}
              </div>
            )}
          </div>
        </div>

        {/* SYSTEM ACTIONS */}
        <div className="card config-card danger-zone">
          <h2 className="config-card-title" style={{ color: 'var(--red-text)' }}>
            <ShieldAlert size={18} style={{ color: 'var(--red)' }} />
            Zona de Peligro / Pruebas
          </h2>
          <p className="config-card-desc">
            Carga información ficticia para evaluar la app o vacía toda la base de datos de manera definitiva.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
            <button className="btn btn-primary" onClick={handleLoadDemo} style={{ width: '100%', background: 'var(--blue)' }}>
              <RefreshCw size={16} />
              Cargar Datos Demo
            </button>

            <button className="btn btn-danger" onClick={handleClearData} style={{ width: '100%' }}>
              <Trash2 size={16} />
              Vaciar Base de Datos
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .config-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 16px;
        }

        .config-card {
          margin-bottom: 0;
          display: flex;
          flex-direction: column;
        }

        .config-card-title {
          font-size: 15px;
          font-weight: 700;
          margin-bottom: 12px;
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text);
        }

        .config-card-desc {
          font-size: 12px;
          color: var(--text-secondary);
          line-height: 1.5;
        }

        .config-card.danger-zone {
          border-color: var(--red);
          background: rgba(239, 68, 68, 0.02);
        }

        .custom-fields-list {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .custom-field-chip {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 5px 8px 5px 10px;
          border-radius: 20px;
          background: var(--blue-bg);
          color: var(--blue-text, var(--blue));
          font-size: 12px;
          font-weight: 600;
        }

        .custom-field-chip em {
          font-style: normal;
          opacity: 0.7;
          font-weight: 500;
        }

        .custom-field-chip button {
          display: flex;
          align-items: center;
          justify-content: center;
          background: none;
          border: none;
          cursor: pointer;
          color: inherit;
          opacity: 0.7;
          padding: 2px;
        }

        .custom-field-chip button:hover {
          opacity: 1;
        }

        .theme-options {
          display: flex;
          gap: 8px;
          margin-top: 14px;
        }

        .theme-option {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          padding: 14px 8px;
          border-radius: var(--radius-sm);
          border: 1px solid var(--border);
          background: var(--bg-input);
          color: var(--text-secondary);
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .theme-option.active {
          border-color: var(--blue);
          background: var(--blue-bg);
          color: var(--blue-text, var(--blue));
        }

        .pin-status-badge {
          display: inline-flex;
          align-self: flex-start;
          padding: 4px 10px;
          border-radius: 20px;
          background: var(--green-bg);
          color: var(--green-text);
          font-size: 12px;
          font-weight: 700;
        }
      `}</style>
    </div>
  );
}
