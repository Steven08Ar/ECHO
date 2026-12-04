import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Switch, View } from 'react-native';
import { api, Answer, ApiError, Detail, Draft, EventType } from '../../api';
import { useSession } from '../../session';
import { Body, Button, Card, ErrorText, Input, Muted, Screen, Title, Warning } from '../../ui';

export default function ObjectScreen() {
  const { codigo } = useLocalSearchParams<{ codigo: string }>();
  const { session, ready, setSession } = useSession();
  const token = session?.token;
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setDetail(await api<Detail>(`/objects/${codigo}`, token));
      setError('');
    } catch (e) {
      if ((e as ApiError).status === 401) return setSession(null);
      setDetail(null);
      setError((e as Error).message);
    }
  }, [codigo, token]);

  useFocusEffect(useCallback(() => { if (ready) load(); }, [ready, load]));

  if (!detail) return <Screen><ErrorText>{error}</ErrorText><Muted>{error ? '' : 'Cargando…'}</Muted></Screen>;
  const { objeto, rol, tipos_permitidos, eventos } = detail;

  return (
    <Screen>
      <Title>{objeto.nombre}</Title>
      <Muted>{[objeto.marca, objeto.modelo].filter(Boolean).join(' ')}</Muted>
      <Muted>{rol ? `Su rol: ${rol}` : 'Vista de visitante: solo lectura'}</Muted>

      <Chat codigo={codigo} token={token} />

      {tipos_permitidos.length > 0
        ? <NewEvent codigo={codigo} token={token} allowed={tipos_permitidos} onSaved={load} />
        : !session && <Button secondary label="Iniciar sesión para registrar" onPress={() => router.push('/login')} />}

      <Title>Historial</Title>
      {eventos.length === 0 && <Muted>No hay eventos para mostrar.</Muted>}
      {eventos.map((e) => (
        <Card key={e.id}>
          <Muted>{e.fecha} · {e.tipo} · {e.autor ?? e.rol_autor}{e.costo ? ` · $${Number(e.costo).toLocaleString('es-CO')} COP` : ''}</Muted>
          <Body>{e.descripcion}</Body>
        </Card>
      ))}
    </Screen>
  );
}

function Chat({ codigo, token }: { codigo: string; token?: string }) {
  const [question, setQuestion] = useState('');
  const [log, setLog] = useState<(Answer & { pregunta: string })[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function ask() {
    const pregunta = question.trim();
    if (pregunta.length < 2 || busy) return;
    setBusy(true); setError('');
    try {
      const a = await api<Answer>(`/objects/${codigo}/chat`, token, { pregunta });
      setLog((l) => [...l, { ...a, pregunta }]);
      setQuestion('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <Title>Pregúntale al objeto</Title>
      {log.map((m, i) => (
        <View key={i} style={{ gap: 6 }}>
          <Muted>{m.pregunta}</Muted>
          {m.advertencia && <Warning>{m.advertencia}</Warning>}
          <Body>{m.respuesta}</Body>
        </View>
      ))}
      <Input placeholder="¿Cuándo fue tu último mantenimiento?" value={question} onChangeText={setQuestion} maxLength={600} onSubmitEditing={ask} />
      <ErrorText>{error}</ErrorText>
      <Button label="Preguntar" busy={busy} disabled={question.trim().length < 2} onPress={ask} />
      <Muted>Respuesta generada por IA a partir del manual y el historial. Verifique antes de actuar.</Muted>
    </Card>
  );
}

function NewEvent({ codigo, token, allowed, onSaved }:
  { codigo: string; token?: string; allowed: EventType[]; onSaved: () => void }) {
  const [text, setText] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [origin, setOrigin] = useState<'ia' | 'manual'>('ia');
  const [cost, setCost] = useState('');
  const [isPublic, setPublic] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true); setError('');
    try { await action(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  const structure = () => run(async () => {
    const d = await api<Draft>(`/objects/${codigo}/events/draft`, token, { texto: text });
    setDraft(d); setOrigin('ia'); setCost(d.costo?.toString() ?? '');
  });

  function writeByHand() {
    const today = new Date().toLocaleDateString('sv-SE'); // AAAA-MM-DD en hora local
    setDraft({ tipo: allowed[0], descripcion: text, costo: null, fecha: today });
    setOrigin('manual'); setCost(''); setError('');
  }

  const confirm = () => run(async () => {
    const costo = cost.trim() ? Number(cost) : null;
    if (costo !== null && !(costo >= 0)) throw new Error('El costo debe ser un número sin puntos ni símbolos');
    await api(`/objects/${codigo}/events`, token, { ...draft, costo, origen: origin, publico: isPublic });
    setDraft(null); setText(''); setPublic(false);
    onSaved();
  });

  if (!draft) {
    return (
      <Card>
        <Title>Registrar un evento</Title>
        <Input multiline placeholder="Ej.: hoy limpié el equipo" value={text} onChangeText={setText} maxLength={2000} />
        <ErrorText>{error}</ErrorText>
        <Button label="Organizar con IA" busy={busy} disabled={text.trim().length < 3} onPress={structure} />
        <Button secondary label="Llenar a mano" onPress={writeByHand} />
      </Card>
    );
  }

  return (
    <Card>
      <Title>Revise antes de guardar</Title>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {allowed.map((t) => <Button key={t} label={t} secondary={draft.tipo !== t} onPress={() => setDraft({ ...draft, tipo: t })} />)}
      </View>
      {!allowed.includes(draft.tipo) && <ErrorText>Su rol no puede registrar «{draft.tipo}». Elija otro tipo.</ErrorText>}
      <Input multiline placeholder="Descripción" value={draft.descripcion} onChangeText={(descripcion) => setDraft({ ...draft, descripcion })} />
      <Input placeholder="Fecha (AAAA-MM-DD)" value={draft.fecha} onChangeText={(fecha) => setDraft({ ...draft, fecha })} />
      <Input placeholder="Costo en COP (opcional)" keyboardType="numeric" value={cost} onChangeText={setCost} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Switch value={isPublic} onValueChange={setPublic} accessibilityLabel="Visible para visitantes" />
        <Body>Visible para visitantes (sin costo ni autor)</Body>
      </View>
      <ErrorText>{error}</ErrorText>
      <Button label="Confirmar y guardar" busy={busy} disabled={!allowed.includes(draft.tipo) || !draft.descripcion.trim()} onPress={confirm} />
      <Button secondary label="Descartar" onPress={() => { setDraft(null); setError(''); }} />
    </Card>
  );
}
