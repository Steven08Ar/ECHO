import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Button, Card, ErrorText, Input, Muted, Screen } from '../ui';

const open = (codigo: string) => router.replace({ pathname: '/o/[codigo]', params: { codigo } });

export default function Scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const [manual, setManual] = useState('');
  const [error, setError] = useState('');
  const done = useRef(false);

  function onScan({ data }: { data: string }) {
    if (done.current) return;
    const match = data.match(/\/o\/([\w-]+)\/?$/);
    if (!match) return setError('Este QR no pertenece a ECHO');
    done.current = true;
    open(match[1]);
  }

  return (
    <Screen>
      {permission?.granted ? (
        <View style={{ aspectRatio: 1, borderRadius: 14, overflow: 'hidden' }}>
          <CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={onScan} />
        </View>
      ) : (
        <Button label="Permitir uso de la cámara" onPress={requestPermission} />
      )}
      <ErrorText>{error}</ErrorText>
      <Card>
        <Muted>¿No funciona la cámara? Escriba el código del objeto.</Muted>
        <Input placeholder="Código (ej. impresora)" autoCapitalize="none" value={manual} onChangeText={setManual} />
        <Button secondary label="Abrir" disabled={!manual.trim()} onPress={() => open(manual.trim().toLowerCase())} />
      </Card>
    </Screen>
  );
}
