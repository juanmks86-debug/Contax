import React, { useContext, useState } from 'react';
import { InventoryContext } from '../context/InventoryContext';
import { RUBROS } from '../utils/businessTypes';
import { hasLocalAccount, loginLocalAccount, registerLocalAccount } from '../utils/localAuth';
import { Store, LockKeyhole } from 'lucide-react';

export default function Login({ onLogin }) {
  const { updateConfig } = useContext(InventoryContext);
  const [registering, setRegistering] = useState(!hasLocalAccount());
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [logo, setLogo] = useState('🏪');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return; }
    setBusy(true);
    try {
      if (registering) {
        if (!name.trim() || !businessName.trim() || !businessType) throw new Error('Completá todos los campos obligatorios.');
        const account = await registerLocalAccount({ name, email, password, businessName, businessType, logo });
        updateConfig({ businessName: account.businessName, businessType: account.businessType, logo: account.logo, currency: '$' });
        onLogin(account);
      } else {
        const account = await loginLocalAccount(email, password);
        onLogin(account);
      }
    } catch (err) { setError(err.message || 'No se pudo completar el acceso.'); }
    finally { setBusy(false); }
  };

  return (
    <div className="onboarding-screen">
      <div className="onboarding-card">
        <div className="onboarding-icon"><Store size={28} /></div>
        <h1 className="onboarding-title">{registering ? 'Crear cuenta en Contax' : 'Bienvenido a Contax'}</h1>
        <p className="onboarding-subtitle">
          {registering ? 'Creá tu acceso local y configurá tu negocio. Los datos quedan en este navegador.' : 'Ingresá con tu cuenta local para continuar.'}
        </p>
        <form onSubmit={submit}>
          {registering && <>
            <div className="form-field"><label>Nombre y apellido</label><input value={name} onChange={e => setName(e.target.value)} autoComplete="name" required /></div>
          </>}
          <div className="form-field"><label>Correo electrónico</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" required /></div>
          <div className="form-field"><label>Contraseña</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={registering ? 'new-password' : 'current-password'} minLength={8} required /></div>
          {registering && <>
            <div className="form-field"><label>Nombre del negocio</label><input value={businessName} onChange={e => setBusinessName(e.target.value)} placeholder="Ej.: Almacén Don Carlos" required maxLength={40} /></div>
            <div className="form-field"><label>Rubro del negocio</label><select value={businessType} onChange={e => setBusinessType(e.target.value)} required><option value="">Seleccioná una opción</option>{RUBROS.map(r => <option key={r.id} value={r.id}>{r.icon} {r.label}</option>)}</select></div>
            <div className="form-field"><label>Emoji del negocio</label><input value={logo} onChange={e => setLogo(e.target.value)} maxLength={4} /></div>
          </>}
          {error && <p role="alert" style={{color:'var(--red-text)',fontSize:13,marginBottom:12}}>{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={busy} style={{width:'100%',marginTop:8}}>{busy ? 'Procesando...' : registering ? 'Crear cuenta y continuar' : 'Iniciar sesión'}</button>
        </form>
        {hasLocalAccount() && <button type="button" className="btn" onClick={() => {setRegistering(v => !v);setError('');}} style={{width:'100%',marginTop:12}}>
          {registering ? 'Ya tengo una cuenta · Iniciar sesión' : 'Crear cuenta local'}
        </button>}
        <p style={{fontSize:11,color:'var(--text-secondary)',lineHeight:1.5,marginTop:16}}>
          <LockKeyhole size={12} style={{verticalAlign:'middle'}} /> Cuenta local protegida con contraseña cifrada mediante derivación criptográfica. No se sincroniza con otros dispositivos ni reemplaza un sistema de autenticación en servidor.
        </p>
      </div>
    </div>
  );
}
