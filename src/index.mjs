// motor-tributario-br — biblioteca pura de cálculo tributário brasileiro.
// Sem interface, sem conta, sem banco, sem rede, sem variável de ambiente.
// Ferramenta educacional: não é parecer fiscal.
export * from './engines.mjs';
export * from './credito-presumido-2027.mjs';
export * from './money.mjs';
export { loadBases, normalizeText, digitsOnly } from './bases.mjs';
export { loadCatalogs } from './catalogs.mjs';
