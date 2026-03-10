export const SYMBOL = { add:"+", sub:"−", mul:"×", div:"÷" };

export const MODE_LABEL = {
  add:"Addition",
  sub:"Subtraction",
  mul:"Multiplication",
  div:"Division"
};

export function getRange(level) {
  return level==="easy"?10:level==="medium"?100:1000;
}

export function calcAnswer(mode,n1,n2) {
  if(mode==="add") return n1+n2;
  if(mode==="sub") return n1-n2;
  if(mode==="mul") return n1*n2;
  if(mode==="div") return parseFloat((n1/n2).toFixed(2));
  return 0;
}
