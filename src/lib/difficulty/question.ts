/**
 * Turns the generated lobby commands into a question for the BAR PvE stats
 * service (https://pve.bar): how often do lobbies with these settings win?
 */

/** Lobby commands that set up the room; every other one sets a game option */
const ROOM_COMMANDS = new Set([
    'preset',
    'autobalance',
    'addbox',
    'clearbox',
    'rename',
    'balance',
    'debugcommands',
]);

export interface StatsQuestion {
    /** The request body, ready to send */
    body: string;
    /** Player seats in the lobby (`!teamsize`) */
    seats: number;
}

/**
 * The question for a lobby set up by these commands. It names no player and
 * no game, so the service lists nothing and answers for the settings alone.
 *
 * @returns Nothing while the commands name no map or no seats.
 */
export function toStatsQuestion(
    commandText: string
): StatsQuestion | undefined {
    const options: Record<string, string> = {};
    let map = '';
    let seats = 0;

    for (const line of commandText.split('\n')) {
        // "$welcome-message ..." and the like are not lobby commands
        if (!line.startsWith('!')) continue;
        const [head, ...words] = line.slice(1).split(' ');
        const name = head.toLowerCase();

        if (name === 'map') map = words.join(' ');
        else if (name === 'teamsize') seats = Number(words[0]);
        else if (name === 'bset') {
            const [option, ...value] = words;
            if (option) options[option.toLowerCase()] = value.join(' ');
        } else if (!ROOM_COMMANDS.has(name)) options[name] = words.join(' ');
    }

    if (!map || !Number.isInteger(seats) || seats < 1) return undefined;

    return {
        seats,
        body: JSON.stringify({
            ai_type: 'Raptors',
            map,
            game_settings: options,
            // An empty list asks for no player's record
            player_names: [],
            player_filter_requested: true,
            encounter_context: {
                human_team_size: seats,
                // Asks for the answer at every lobby size up to this one
                human_team_capacity: seats,
                enemy_ai_count: 1,
                enemy_ai_names: ['RaptorsAI'],
                // Nobody plays with a resource bonus
                human_player_income_multipliers: Array(seats).fill(1),
            },
        }),
    };
}
