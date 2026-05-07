export const loadStripe = async (publishableKey: string) => {
  const w = window as any;
  if (!w.Stripe) {
    const script = document.createElement('script');
    script.src = 'https://js.stripe.com/v3';
    script.async = true;
    await new Promise<void>((resolve, reject) => {
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Stripe.js'));
      document.head.appendChild(script);
    });
  }
  return w.Stripe(publishableKey);
};
