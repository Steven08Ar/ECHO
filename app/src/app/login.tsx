import { router } from 'expo-router';
import { useState } from 'react';
import { api } from '../api';
import { useSession } from '../session';
import { Button, Card, ErrorText, Input, Screen } from '../ui';

export default function Login() {
  const { setSession } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function enter() {
    setBusy(true); setError('');
    try {
      setSession(await api<{ token: string; nombre: string }>('/auth/login', null, { email, password }));
      if (router.canGoBack()) router.back(); else router.replace('/');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Card>
        <Input placeholder="Correo" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Input placeholder="Contraseña" secureTextEntry value={password} onChangeText={setPassword} onSubmitEditing={enter} />
        <ErrorText>{error}</ErrorText>
        <Button label="Entrar" busy={busy} disabled={!email || !password} onPress={enter} />
      </Card>
    </Screen>
  );
}
