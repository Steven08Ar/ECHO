import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { api, EchoObject } from '../api';
import { useSession } from '../session';
import { Button, Card, ErrorText, Muted, Screen, Title } from '../ui';

export default function Home() {
  const { session, setSession } = useSession();
  const [objects, setObjects] = useState<EchoObject[]>([]);
  const [error, setError] = useState('');

  useFocusEffect(useCallback(() => {
    api<EchoObject[]>('/objects')
      .then((o) => { setObjects(o); setError(''); })
      .catch((e) => setError(e.message));
  }, []));

  return (
    <Screen>
      <Muted>Todo objeto tiene una historia. Ahora puede contártela.</Muted>
      <Button label="Escanear código QR" onPress={() => router.push('/scan')} />
      <ErrorText>{error}</ErrorText>
      {objects.map((o) => (
        <Card key={o.codigo}>
          <Title>{o.nombre}</Title>
          <Muted>{[o.marca, o.modelo].filter(Boolean).join(' ') || 'Sin marca ni modelo registrados'}</Muted>
          <Button secondary label="Abrir" onPress={() => router.push({ pathname: '/o/[codigo]', params: { codigo: o.codigo } })} />
        </Card>
      ))}
      {session
        ? <><Muted>Sesión de {session.nombre}</Muted><Button secondary label="Cerrar sesión" onPress={() => setSession(null)} /></>
        : <Button secondary label="Iniciar sesión" onPress={() => router.push('/login')} />}
    </Screen>
  );
}
