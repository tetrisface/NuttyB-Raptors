/**
 * Tests for the difficulty estimate: the question built from the generated
 * commands, and the reading of the stats service's answer.
 */

import { describe, expect, test } from 'bun:test';

import { generateCommands } from '@/lib/command-generator/command-generator';
import { DEFAULT_CONFIGURATION } from '@/lib/command-generator/data/configuration';
import {
    compareWinChance,
    describeWinsInTen,
    estimateFor,
    formatWinChance,
    readEstimate,
    winsInTen,
} from '@/lib/difficulty/estimate';
import { toStatsQuestion } from '@/lib/difficulty/question';
import { parseDifficultyVariant } from '@/lib/difficulty/variants';

import { getBundle } from './utils/bundle';

const COMMANDS = [
    '!preset coop',
    '!teamsize 12',
    '!raptor_difficulty epic',
    '!bSet multiplier_resourceincome 1.5',
    '!draft_mode disabled',
    '$welcome-message This lobby was created using a configurator.',
    '!rename NuttyB CE [Normal][1_3x QHP 1_3x HP]',
    '!bSet draft_mode fair',
    '!balance',
    '!map Raptor Crater',
    '!addbox 82 82 117 117 2',
    '!clearbox 1',
    '!teamsize 16',
    '!bset tweakdefs AAAA',
].join('\n');

describe('toStatsQuestion', () => {
    const question = toStatsQuestion(COMMANDS);
    const body = JSON.parse(question?.body ?? '{}');

    test('takes the map and the last team size from the commands', () => {
        expect(body.map).toBe('Raptor Crater');
        expect(question?.seats).toBe(16);
    });

    test('reads game options with and without !bset, the last one winning', () => {
        expect(body.game_settings).toEqual({
            raptor_difficulty: 'epic',
            multiplier_resourceincome: '1.5',
            draft_mode: 'fair',
            tweakdefs: 'AAAA',
        });
    });

    test('asks about a full lobby of unboosted players against Raptors', () => {
        expect(body.ai_type).toBe('Raptors');
        expect(body.encounter_context).toEqual({
            human_team_size: 16,
            human_team_capacity: 16,
            enemy_ai_count: 1,
            enemy_ai_names: ['RaptorsAI'],
            human_player_income_multipliers: Array(16).fill(1),
        });
    });

    test('names no player and no game', () => {
        expect(body.player_names).toEqual([]);
        expect(body.player_filter_requested).toBe(true);
        expect(body.game_id).toBeUndefined();
    });

    test('asks nothing without a map or seats', () => {
        expect(toStatsQuestion('')).toBeUndefined();
        expect(toStatsQuestion('!teamsize 12')).toBeUndefined();
        expect(toStatsQuestion('!map Raptor Crater')).toBeUndefined();
    });

    test('covers every tweak slot the configurator generates', () => {
        const bundle = getBundle();
        if (!bundle) return; // No bundle synced: nothing to generate from
        const { commands } = generateCommands(
            DEFAULT_CONFIGURATION,
            bundle.files
        );
        const generated = JSON.parse(
            toStatsQuestion(commands.map((c) => c.command).join('\n'))?.body ??
                '{}'
        );
        const slots = commands.filter((c) => c.slot).length;
        expect(slots).toBeGreaterThan(0);
        expect(
            Object.keys(generated.game_settings).filter((key) =>
                key.startsWith('tweak')
            )
        ).toHaveLength(slots);
        expect(generated.map).toBe('Full Metal Plate');
    });
});

const ANSWER = {
    difficulty_estimate: {
        player_win_probability: 0.136,
        evidence_games: 97170,
        confidence: { level: 'high', plus_minus_points: 4.5 },
    },
    team_sizes: [
        {
            human_team_size: 12,
            challenge: 23.8,
            player_win_probability: 0.285,
            percentile: 41,
        },
        {
            human_team_size: 1,
            challenge: 34,
            player_win_probability: 0.012,
            percentile: 98,
            uncertain: true,
        },
        { human_team_size: 8, challenge: 17, player_win_probability: 0.136 },
        { human_team_size: 9, challenge: 'broken' },
    ],
    difficulty_histogram: {
        bins: [
            { lower_bound: 0, upper_bound: 17, games: 300, wins: 250 },
            { lower_bound: 17, upper_bound: 34, games: 100, wins: 10 },
        ],
        total_games: 400,
    },
};

describe('readEstimate', () => {
    const estimate = readEstimate(ANSWER);

    test('lists the lobby sizes in order and skips broken ones', () => {
        expect(estimate?.sizes.map((size) => size.players)).toEqual([1, 8, 12]);
    });

    test('turns the answer into shares and positions between 0 and 1', () => {
        expect(estimate?.sizes[0]).toEqual({
            players: 1,
            winChance: 0.012,
            harderThan: 0.98,
            position: 1,
            uncertain: true,
        });
        expect(estimate?.sizes[1]).toEqual({
            players: 8,
            winChance: 0.136,
            harderThan: undefined,
            position: 0.5,
            uncertain: false,
        });
    });

    test('keeps the margin, the game count and the played games', () => {
        expect(estimate?.plusMinus).toBe(4.5);
        expect(estimate?.games).toBe(97170);
        expect(estimate?.played).toEqual([
            { from: 0, to: 0.5, games: 300 },
            { from: 0.5, to: 1, games: 100 },
        ]);
    });

    test('says whether the service had read the tweaks', () => {
        expect(estimate?.isWithoutTweaks).toBe(false);
        expect(
            readEstimate({ ...ANSWER, tweak_content_pending: true })
                ?.isWithoutTweaks
        ).toBe(true);
    });

    test('gives nothing when the service gave no win chance', () => {
        expect(readEstimate({ degradation: { reason: 'endless_mode' } })).toBe(
            undefined
        );
        expect(readEstimate({ team_sizes: [] })).toBeUndefined();
        expect(readEstimate(null)).toBeUndefined();
        expect(readEstimate('nonsense')).toBeUndefined();
    });

    test('picks a lobby size, a full lobby by default', () => {
        if (!estimate) throw new Error('no estimate');
        expect(estimateFor(estimate).players).toBe(12);
        expect(estimateFor(estimate, 8).players).toBe(8);
        // No estimate for 10 or 4 players: the nearest size answers
        expect(estimateFor(estimate, 10).players).toBe(8);
        expect(estimateFor(estimate, 16).players).toBe(12);
    });
});

describe('wording', () => {
    test('writes a win chance as a whole percent', () => {
        expect(formatWinChance(0.286)).toBe('29%');
        expect(formatWinChance(0.004)).toBe('under 1%');
    });

    test('counts winners out of ten lobbies', () => {
        expect(winsInTen(0.285)).toBe(3);
        expect(winsInTen(0.02)).toBe(0);
        expect(describeWinsInTen(0.285)).toBe('About 3 in 10 lobbies win');
        // A filled dot would promise too much, and so would an empty row
        expect(describeWinsInTen(0.07)).toBe('About 1 in 10 lobbies win');
        expect(describeWinsInTen(0.02)).toBe(
            'Almost no lobby wins: fewer than 1 in 20'
        );
        expect(describeWinsInTen(0.97)).toBe('Almost every lobby wins');
    });

    test('calls a gap inside the margin the same difficulty', () => {
        expect(compareWinChance(0.25, 0.285, 4.5)).toBe('same');
        expect(compareWinChance(0.07, 0.285, 4.5)).toBe('harder');
        expect(compareWinChance(0.44, 0.285, 4.5)).toBe('easier');
    });
});

describe('parseDifficultyVariant', () => {
    test('accepts a known variant and nothing else', () => {
        expect(parseDifficultyVariant('line')).toBe('line');
        expect(parseDifficultyVariant('nonsense')).toBeUndefined();
        expect(parseDifficultyVariant(null)).toBeUndefined();
    });
});
