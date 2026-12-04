import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

type Session = { token: string; nombre: string } | null;
const Ctx = createContext<{ session: Session; ready: boolean; setSession: (s: Session) => void }>({
  session: null, ready: false, setSession: () => {},
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setState] = useState<Session>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem('echo.session')
      .then((v) => v && setState(JSON.parse(v)))
      .finally(() => setReady(true));
  }, []);
  const setSession = (s: Session) => {
    setState(s);
    if (s) AsyncStorage.setItem('echo.session', JSON.stringify(s));
    else AsyncStorage.removeItem('echo.session');
  };
  return <Ctx.Provider value={{ session, ready, setSession }}>{children}</Ctx.Provider>;
}

export const useSession = () => useContext(Ctx);
