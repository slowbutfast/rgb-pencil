## ADDED Requirements

### Requirement: View menu tolerates pointer travel
On pointer devices that match `(hover: hover) and (pointer: fine)`, the view-mode dropdown SHALL stay open while the pointer travels from the trigger to the dropdown, and SHALL NOT close at any pointer position between the trigger's bottom edge and the dropdown's top edge. The invisible hover bridge SHALL span that whole distance, including the dropdown's border width, with no uncovered line at any device pixel ratio or browser zoom. After the pointer leaves the trigger, bridge, and dropdown, the menu SHALL close only after a `150 ms` delay; the delay SHALL be cancelled if the pointer re-enters any of them, and the menu SHALL NOT close if the pointer is over the menu when the delay ends. Click, tap, keyboard, and focus-out behaviour SHALL be unchanged.

#### Scenario: No position in the gap closes the menu
- **WHEN** the menu is open and the pointer is moved in sub-pixel steps from `1` px inside the trigger's bottom edge to `2` px inside the dropdown's top edge
- **THEN** the menu SHALL remain open at every position, at device pixel ratios `1` and `2`

#### Scenario: Pointer resting in the gap keeps the menu open
- **WHEN** the pointer rests anywhere between the trigger and the dropdown for `1` second
- **THEN** the menu SHALL remain open

#### Scenario: Leaving the menu closes it after the delay
- **WHEN** the pointer leaves the trigger, bridge, and dropdown
- **THEN** the menu SHALL still be open at `100 ms` and SHALL be closed by `200 ms`

#### Scenario: Re-entering within the delay cancels the close
- **WHEN** the pointer leaves the menu and re-enters the trigger or dropdown `100 ms` later
- **THEN** the menu SHALL remain open and no close SHALL occur at `150 ms`

#### Scenario: Delay does not affect other close paths
- **WHEN** the user presses Escape, selects an option, presses outside the menu, or moves keyboard focus outside it
- **THEN** the menu SHALL close immediately as before
