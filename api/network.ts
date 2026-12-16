// api/network.ts
import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';

export function useIsOnline(): boolean {
  // Optymistycznie zakładamy połączenie przy pierwszym renderze,
  // żeby nie wyświetlić fałszywego komunikatu "brak sieci" użytkownikowi z internetem.
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOnline(state.isConnected === true);
    });
    // Obowiązkowe sprzątanie subskrypcji przy odmontowaniu komponentu.
    return () => unsubscribe();
  }, []);

  return online;
}
