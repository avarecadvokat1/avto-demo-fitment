import { readFileSync } from 'node:fs';
import { evaluateDemoFitment } from '../src/index.js';

// Only reads the bundled synthetic fixture, not user-supplied paths.
const result = evaluateDemoFitment(readFileSync(new URL('./input.json',import.meta.url),'utf8'));
console.log(JSON.stringify(result,null,2));
if (!result.ok) process.exitCode = 1;
