'use client';

import { useMemo } from 'react';

import { useCustomTweaksContext } from '@/components/contexts/custom-tweaks-context';
import { useLuaBundleContext } from '@/components/contexts/lua-bundle-context';
import { useEstimate } from '@/hooks/use-estimate';
import { generateCommands } from '@/lib/command-generator/command-generator';
import type { EstimateState } from '@/lib/difficulty/client';
import { toStatsQuestion } from '@/lib/difficulty/question';
import type { Preset } from '@/lib/presets/registry';
import { resolvePresetTweaks } from '@/lib/presets/resolver';

/**
 * The stats service's estimate for what selecting a preset sets up: its
 * settings, its tweaks and the custom tweaks that are switched on.
 *
 * @param preset Nothing asks nothing
 */
export function usePresetEstimate(
    preset: Preset | undefined
): EstimateState | undefined {
    const { luaFiles } = useLuaBundleContext();
    const { getEnabledTweaks } = useCustomTweaksContext();

    const question = useMemo(() => {
        if (!preset || luaFiles.length === 0) return undefined;
        try {
            // shortcut: a preset's remote tweak files are left out; load them
            // as the active preset's are before this ships
            const { commands } = generateCommands(
                preset.configuration,
                luaFiles,
                [
                    ...getEnabledTweaks(),
                    ...resolvePresetTweaks(preset, luaFiles),
                ],
                preset.name
            );
            return toStatsQuestion(
                commands.map((command) => command.command).join('\n')
            );
        } catch {
            // A preset whose commands cannot be built has no estimate either
            return undefined;
        }
    }, [preset, luaFiles, getEnabledTweaks]);

    return useEstimate(question?.body);
}
