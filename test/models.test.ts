import { describe, expect, it } from 'vitest';
import { workersAI } from '../src/models.js';

/** A fake AI binding that records what reaches it. */
function fake() {
	const calls: { model: string; inputs: Record<string, unknown>; options?: unknown }[] = [];
	const binding = {
		marker: 'binding',
		async run(this: { marker: string }, model: string, inputs: Record<string, unknown>, options?: unknown) {
			if (this?.marker !== 'binding') throw new Error('run lost its this');
			calls.push({ model, inputs, options });
			return { response: 'ok', usage: { prompt_tokens: 1, completion_tokens: 1 } };
		},
		gateway(this: { marker: string }, id: string) {
			if (this?.marker !== 'binding') throw new Error('gateway lost its this');
			return { id };
		},
	};
	return { binding, calls };
}

describe('workersAI', () => {
	it('sends @cf models with the thinking switch and the gateway option', async () => {
		const { binding, calls } = fake();
		const model = workersAI(binding, '@cf/google/gemma-4-26b-a4b-it', { thinking: false, gateway: { id: 'bateria' } });
		await model.doGenerate({ prompt: [{ role: 'user', content: [{ type: 'text', text: 'oi' }] }] } as never);
		expect(calls).toHaveLength(1);
		expect(calls[0].model).toBe('@cf/google/gemma-4-26b-a4b-it');
		expect((calls[0].inputs.chat_template_kwargs as { enable_thinking: boolean }).enable_thinking).toBe(false);
		expect(JSON.stringify(calls[0].options)).toContain('bateria');
	});

	it('keeps the rest of the binding reachable with its this', () => {
		const { binding } = fake();
		expect(() => workersAI(binding, '@cf/x/y', { gateway: { id: 'g' } })).not.toThrow();
	});
});
