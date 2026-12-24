/**
 * What the BAR PvE stats service says about a lobby's settings, in the terms
 * the configurator shows: win chances, never the service's own 0-34 score.
 */

/** The estimate for one lobby size */
export interface SizeEstimate {
    players: number;
    /** Estimated share of lobbies that win, 0-1 */
    winChance: number;
    /** Share of recorded games this setup is harder than, 0-1 */
    harderThan?: number;
    /** Where it sits along the played-games bars, 0 (easiest) to 1 */
    position: number;
    /** Too few games were played at this size to trust the figure */
    uncertain: boolean;
}

/** A group of recorded games of similar difficulty */
export interface PlayedBar {
    /** Where the group starts and ends, 0 (easiest) to 1 */
    from: number;
    to: number;
    games: number;
}

export interface Estimate {
    /** One entry per lobby size, from one player to a full lobby */
    sizes: SizeEstimate[];
    /** The service had not read the tweaks yet: every figure leaves them out */
    isWithoutTweaks: boolean;
    /** How many points either way the win chances are good to */
    plusMinus?: number;
    /** Recorded games behind the estimate */
    games?: number;
    /** Recorded games by difficulty, easiest first */
    played: PlayedBar[];
}

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
    typeof value === 'object' && value !== null;
const list = (value: unknown): Json[] =>
    Array.isArray(value) ? value.filter(isObject) : [];
const number = (value: unknown): number | undefined =>
    typeof value === 'number' && Number.isFinite(value) ? value : undefined;
const unit = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Reads the service's answer.
 *
 * @returns Nothing when it gave no win chance, as for an endless game.
 */
export function readEstimate(answer: unknown): Estimate | undefined {
    if (!isObject(answer)) return undefined;

    const histogram = isObject(answer.difficulty_histogram)
        ? answer.difficulty_histogram
        : {};
    const bins = list(histogram.bins);
    // The service's difficulty scale ends where its last bar does
    const top = number(bins.at(-1)?.upper_bound) ?? 34;

    const sizes = list(answer.team_sizes).flatMap((entry): SizeEstimate[] => {
        const players = number(entry.human_team_size);
        const winChance = number(entry.player_win_probability);
        if (players === undefined || winChance === undefined) return [];
        const percentile = number(entry.percentile);
        return [
            {
                players,
                winChance: unit(winChance),
                harderThan:
                    percentile === undefined
                        ? undefined
                        : unit(percentile / 100),
                position: unit((number(entry.challenge) ?? 0) / top),
                uncertain: entry.uncertain === true,
            },
        ];
    });
    if (sizes.length === 0) return undefined;

    const estimate = isObject(answer.difficulty_estimate)
        ? answer.difficulty_estimate
        : {};
    const confidence = isObject(estimate.confidence) ? estimate.confidence : {};

    return {
        sizes: sizes.sort((a, b) => a.players - b.players),
        isWithoutTweaks: answer.tweak_content_pending === true,
        plusMinus: number(confidence.plus_minus_points),
        games: number(estimate.evidence_games),
        played: bins.map((bin) => ({
            from: unit((number(bin.lower_bound) ?? 0) / top),
            to: unit((number(bin.upper_bound) ?? 0) / top),
            games: number(bin.games) ?? 0,
        })),
    };
}

/**
 * The estimate for a lobby size, or for the nearest size it covers.
 *
 * @param players Nothing means a full lobby
 */
export function estimateFor(
    estimate: Estimate,
    players?: number
): SizeEstimate {
    const full = estimate.sizes[estimate.sizes.length - 1];
    if (players === undefined) return full;
    return estimate.sizes.reduce((nearest, size) =>
        Math.abs(size.players - players) < Math.abs(nearest.players - players)
            ? size
            : nearest
    );
}

/** A win chance as a whole percent: "28%", and "under 1%" for the hopeless */
export function formatWinChance(winChance: number): string {
    const percent = Math.round(winChance * 100);
    return percent < 1 ? 'under 1%' : `${percent}%`;
}

/** How many of ten lobbies win; whole lobbies, so the extremes are 0 and 10 */
export function winsInTen(winChance: number): number {
    return Math.round(unit(winChance) * 10);
}

/** "About 3 in 10 lobbies win", worded apart at both ends */
export function describeWinsInTen(winChance: number): string {
    if (winChance < 0.05) return 'Almost no lobby wins: fewer than 1 in 20';
    if (winChance >= 0.95) return 'Almost every lobby wins';
    // Between the ends a figure of 0 or 10 would say too much
    const wins = Math.min(9, Math.max(1, winsInTen(winChance)));
    return `About ${wins} in 10 lobbies win`;
}

export type Comparison = 'harder' | 'easier' | 'same';

/**
 * How a setup compares with another by win chance. A gap the estimate cannot
 * tell apart counts as the same: both figures are only good to `plusMinus`
 * points.
 */
export function compareWinChance(
    winChance: number,
    otherWinChance: number,
    plusMinus = 5
): Comparison {
    const gap = (winChance - otherWinChance) * 100;
    if (Math.abs(gap) < plusMinus) return 'same';
    return gap < 0 ? 'harder' : 'easier';
}
