/* Starts a demo inside a box and returns the function that ends it. */
import { marketDemo, mathscanDemo } from '../widgets.js';
import { intake } from './intake.js';

const WIDGETS = { mathscan: mathscanDemo, market: marketDemo };
export const mount = (box, name, start) => {
  if (name === 'intake') return intake(box, start);
  const demo = WIDGETS[name]();
  box.replaceChildren(demo);
  return () => { demo.stop?.(); demo.remove(); };
};
