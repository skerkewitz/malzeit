# ADR-6HYD84K8: The eight flowchart shapes with Mermaid brackets of their own are kinds of shape in the core

**Context.** Mermaid 13 has fifteen flowchart shapes with brackets of their own, and malzeit could draw seven of
them. Issue #213 asks for the other eight, for drawing by hand and so that converting a flowchart to shapes and
back (ADR-6HX9EB3K) loses none. Three questions were open: whether they belong to the core or to a library
of shapes (issue #81), whether a parallelogram and a trapezoid are one shape each that can be mirrored, and
whether they carry a meaning (ADR-6HXYHFKM), as flowchart books give them one.

**Decision.** They are eight kinds of shape (ADR-6HPC35GD) in the core: `hexagon`, `parallelogram-right`,
`parallelogram-left`, `trapezoid`, `trapezoid-down`, `double-box`, `double-circle` and `flag`. Each stands for
exactly one pair of brackets. The two directions are two kinds and two entries of the chooser. They stand under
"More shapes", and only the tooltip says what each usually means. The double circle starts with equal sides and
keeps its proportions, as the preset Circle does. File format 17 brings them.

**Alternatives.** One kind with a property for the mirrored form: fewer kinds, but the property would mean
nothing on every other shape, a change of kind would have to clear it, and in a room, where the last value of each
property wins, two people could make a mirrored hexagon. A meaning on each shape: the meanings are seven on
purpose, and the usual sense of these eight differs from book to book. A shape library: connectors, the text
area and the conversion need to know each outline, which a library of pictures would not give them.

**Consequences.** A flowchart in Mermaid's brackets can be drawn without loss. The conversion needs one table
from kind to brackets. The lists in the choosers are longer; in the tool's row the plain and the further shapes share a line, so that it
covers no more of the board. The shapes Mermaid
knows only by name are still missing; a further one is a new kind, an outline, a text area and an icon. Malzeit
0.10.0 and older refuse files of format 17.
