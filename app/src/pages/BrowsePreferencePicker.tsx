import React, { useState } from 'react';

const MAX_VISIBLE_OPTIONS = 8;

interface BrowsePreferenceOption {
    id: number;
    name: string;
    logo?: string | null;
}

interface BrowsePreferencePickerProps {
    id: string;
    searchLabel: string;
    label: string;
    options: BrowsePreferenceOption[];
    selectedIds: number[];
    onToggle: (id: number, checked: boolean) => void;
}

export default function BrowsePreferencePicker({
    id,
    searchLabel,
    label,
    options,
    selectedIds,
    onToggle,
}: BrowsePreferencePickerProps): React.ReactElement {
    const [search, setSearch] = useState('');
    const query = search.trim().toLowerCase();
    const matches = options.filter(({ name }) => name.toLowerCase().includes(query));
    const selected = matches.filter(({ id: optionId }) => selectedIds.includes(optionId));
    const unselected = matches.filter(({ id: optionId }) => !selectedIds.includes(optionId));
    const visible = [...selected, ...unselected.slice(0, Math.max(0, MAX_VISIBLE_OPTIONS - selected.length))];
    const searchId = `${id}-search`;
    const resultsId = `${id}-results`;

    const resultsSummary =
        options.length === 0
            ? `No ${label} are available.`
            : matches.length === 0
              ? `No ${label} match your search.`
              : `Showing ${visible.length} of ${query ? matches.length : options.length} ${label}${query ? ' matching your search' : ''}.${visible.length < matches.length ? ' Search to narrow the list.' : ''}${selected.length ? ` ${selected.length} selected.` : ''}`;

    return (
        <>
            <label className="browse-preferences__search" htmlFor={searchId}>
                <span>{searchLabel}</span>
                <input
                    id={searchId}
                    data-cy={`${id}-search`}
                    type="search"
                    autoComplete="off"
                    aria-describedby={resultsId}
                    value={search}
                    onChange={(event) => setSearch(event.currentTarget.value)}
                />
            </label>
            <p className="browse-preferences__results" id={resultsId} data-cy={`${id}-results`} role="status">
                {resultsSummary}
            </p>
            {visible.length > 0 && (
                <div className="browse-preferences__options" data-cy={`${id}-options`}>
                    {visible.map(({ id: optionId, name, logo }) => (
                        <label className="browse-preferences__option" key={optionId}>
                            <input
                                type="checkbox"
                                checked={selectedIds.includes(optionId)}
                                onChange={(event) => onToggle(optionId, event.currentTarget.checked)}
                            />
                            {logo && <img src={logo} alt="" aria-hidden="true" loading="lazy" />}
                            <span>{name}</span>
                        </label>
                    ))}
                </div>
            )}
        </>
    );
}
