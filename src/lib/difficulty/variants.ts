/**
 * The alternative ways the configurator can show a difficulty estimate. They
 * are prototypes to choose between: the switcher on the page picks one.
 */
export const DIFFICULTY_VARIANTS = [
    {
        id: 'off',
        label: 'Off',
        description: 'The configurator as it is today.',
    },
    {
        id: 'request',
        label: 'On request',
        description:
            'Nothing shows, and nothing is asked, until a button is pressed.',
    },
    {
        id: 'line',
        label: 'Quiet line',
        description: 'One line under the slot meters.',
    },
    {
        id: 'ten',
        label: 'Ten lobbies',
        description: 'Plain words and ten dots instead of a percentage.',
    },
    {
        id: 'sizes',
        label: 'By lobby size',
        description: 'The win chance for every number of players.',
    },
    {
        id: 'played',
        label: 'Among played games',
        description: 'Where the setup sits among the games people played.',
    },
    {
        id: 'versus',
        label: 'Against the preset',
        description: 'Your changes next to the preset they started from.',
    },
    {
        id: 'presets',
        label: 'On the preset cards',
        description: 'A win chance on every preset, to compare before picking.',
    },
] as const;

export type DifficultyVariant = (typeof DIFFICULTY_VARIANTS)[number]['id'];

/** The variant with this id, if it is one */
export function parseDifficultyVariant(
    id: string | null
): DifficultyVariant | undefined {
    return DIFFICULTY_VARIANTS.find((variant) => variant.id === id)?.id;
}
