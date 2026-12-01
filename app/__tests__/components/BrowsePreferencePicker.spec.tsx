import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import BrowsePreferencePicker from '../../src/pages/BrowsePreferencePicker';

describe('BrowsePreferencePicker', () => {
    it('limits visible chips, keeps selected chips visible, and searches the full list', () => {
        const options = Array.from({ length: 10 }, (_, index) => ({
            id: index + 1,
            name: `Genre ${index + 1}`,
        }));
        const onToggle = jest.fn();

        render(
            <BrowsePreferencePicker id="genre" label="genres" searchLabel="Search genres" options={options} selectedIds={[10]} onToggle={onToggle} />
        );

        expect(screen.getAllByRole('checkbox')).toHaveLength(8);
        expect(screen.getByRole('checkbox', { name: 'Genre 10' })).toBeChecked();
        expect(screen.getByRole('status')).toHaveTextContent('Showing 8 of 10 genres');

        fireEvent.change(screen.getByRole('searchbox', { name: 'Search genres' }), { target: { value: 'genre 9' } });
        expect(screen.getAllByRole('checkbox')).toHaveLength(1);
        fireEvent.click(screen.getByRole('checkbox', { name: 'Genre 9' }));
        expect(onToggle).toHaveBeenCalledWith(9, true);

        fireEvent.change(screen.getByRole('searchbox', { name: 'Search genres' }), { target: { value: 'not found' } });
        expect(screen.getByRole('status')).toHaveTextContent('No genres match your search');
        expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    });
});
