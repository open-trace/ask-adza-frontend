import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';

const Ctx = createContext<any>(null);

export function Elements({ stripe, children }: { stripe: Promise<any>; children: React.ReactNode }) {
  const [stripeObj, setStripeObj] = useState<any>(null);
  useEffect(() => {
    stripe.then(setStripeObj);
  }, [stripe]);
  const value = useMemo(() => ({ stripe: stripeObj }), [stripeObj]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function CardElement() {
  const { stripe } = useContext(Ctx);
  const mountRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!stripe || !mountRef.current) return;
    const elements = stripe.elements();
    const card = elements.create('card');
    card.mount(mountRef.current);
    (window as any).__adzaCard = card;
    return () => card.destroy();
  }, [stripe]);
  return <div ref={mountRef} />;
}

export const useStripe = () => useContext(Ctx)?.stripe ?? null;
export const useElements = () => ({ getElement: () => (window as any).__adzaCard ?? null });
