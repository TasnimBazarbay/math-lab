// Ready stories for questions and ready activities for typical mistakes. They work at once, without a download.
// {0}, {1}, {2} are the sizes from the usual text of the question, in the same order, so the numbers are always the same.
// {shape}, {solid} and {face} are the words from that text.

const STORIES = {
  prism: {
    lateral: ['A pencil box is a regular {shape} prism. Its base side is {0} and its height is {1}. Dana covers only the side faces with coloured paper. Find the lateral area of the box.',
      'A paper lantern is a regular {shape} prism without a top and a bottom. Its base side is {0} and its height is {1}. How much paper is in its side faces?',
      'A column in a model of a palace is a regular {shape} prism. Its base side is {0} and its height is {1}. Timur paints only the side faces. Find the painted area.'],
    total: ['A closed tea box has a square base with side {0}. The height of the box is {1}. Find the total surface area of the box.',
      'Madina wraps a gift box with a square base. The side of the base is {0} and the height is {1}. The paper covers every face once. Find the area of the paper.',
      'A wooden block is a right prism with a square base. The base side is {0} and the height is {1}. Arman paints the whole block. Find the painted area.'],
    height: ['A lantern is a regular {shape} prism. The paper on its side faces has area {0}. The base side is {1}. How high is the lantern?',
      'Aliya covered the side faces of a box with {0} of paper. The box is a regular {shape} prism with base side {1}. Find the height of the box.',
      'A glass vase is a regular {shape} prism. The area of its side faces is {0} and its base side is {1}. Find the height of the vase.'],
    edges: ['Nurlan builds {a shape} prism from sticks. He needs one stick for every edge. How many sticks does he need?',
      'A shop makes a wire frame of {a shape} prism. Every edge is one piece of wire. How many pieces are there?',
      'Zarina puts a strip of gold tape on every edge of a box. The box is {a shape} prism. How many strips does she need?']
  },
  cuboid: {
    total: ['A shoe box is a cuboid. Its edges from one corner are {0}, {1} and {2}. Find the surface area of the closed box.',
      'Sanzhar wraps a book in paper. The book is a cuboid with edges {0}, {1} and {2}. The paper covers every face once. Find the area of the paper.',
      'A wooden brick is a cuboid with edges {0}, {1} and {2}. Aigerim paints all its faces. Find the painted area.'],
    diagonal: ['A jewellery box is a cuboid. Its edges from one corner are {0}, {1} and {2}. How long is the longest thin stick that fits inside?',
      'A spider sits in a corner of a glass box. A thread goes straight to the opposite corner through the inside. The edges of the box are {0}, {1} and {2}. How long is the thread?',
      'A box for a gift is a cuboid with edges {0}, {1} and {2}. Find the distance between two opposite corners of the box, through the inside.'],
    cube: ['A puzzle cube has edge {0}. Dias covers all its faces with stickers. Find the area of the stickers.',
      'A sugar cube in a cartoon has edge {0}. Find its surface area.',
      'A soap has the shape of a cube with edge {0}. The paper around it covers every face once. Find the area of the paper.'],
    third: ['A closed box is a cuboid. Two edges from one corner are {0} and {1}. The box is made of {2} of cardboard. Find the third edge.',
      'Kamila painted a wooden cuboid all over and covered {2}. Two edges from one corner are {0} and {1}. Find the third edge.',
      'A gift box needs {2} of paper to cover every face once. Two edges from one corner are {0} and {1}. Find the third edge.']
  },
  pyramid: {
    apothem: ['A model of a pyramid is a regular square pyramid made of paper. Its base side is {0} and its height is {1}. Find the height of its side face, the apothem.',
      'A candle is a regular square pyramid with base side {0} and height {1}. An ant walks from the middle of a base side straight up to the top. How long is its path?',
      'Arsen makes a roof for a toy tower. The roof is a regular square pyramid with base side {0} and height {1}. Find the apothem of the roof.'],
    lateral: ['The roof of a toy house is a regular square pyramid. Its base side is {0} and its apothem is {1}. Find the area of the four side faces.',
      'A paper hat is a regular square pyramid without a base. The base side is {0} and the apothem is {1}. How much paper is in the hat?',
      'Inkar paints the side faces of a wooden regular square pyramid. The base side is {0} and the apothem is {1}. Find the painted area.'],
    total: ['A closed box for tea is a regular square pyramid. Its base side is {0} and its height is {1}. Find its total surface area.',
      'A gift box is a regular square pyramid with base side {0} and height {1}. It is closed from all sides. How much cardboard is in its faces?',
      'Alikhan paints a wooden regular square pyramid all over, with the base. The base side is {0} and the height is {1}. Find the painted area.'],
    edges: ['Dana builds a pyramid from sticks. Its base is {a face}. She needs one stick for every edge. How many sticks does she need?',
      'A wire lamp is a pyramid. Its base is {a face}. Every edge is one piece of wire. How many pieces are there?',
      'A tent has the shape of a pyramid. The floor is {a face}, and there is a pole along every edge. How many poles are there?']
  },
  'truncated-pyramid': {
    apothem: ['A flower pot is a regular square truncated pyramid. The sides of its bases are {0} and {1}. Its height is {2}. Find the height of its side face, the apothem.',
      'A stand for a cup is a regular square truncated pyramid with base sides {0} and {1} and height {2}. Find its apothem.',
      'A cake is a regular square truncated pyramid. The sides of its bases are {0} and {1}, and the height is {2}. An ant goes up the middle of a side face by the shortest way. How long is its path?'],
    lateral: ['A lampshade is a regular square truncated pyramid without a top and a bottom. The sides of its bases are {0} and {1}. The apothem is {2}. How much cloth is in the lampshade?',
      'Miras paints the side faces of a wooden stand. The stand is a regular square truncated pyramid with base sides {0} and {1} and apothem {2}. Find the painted area.',
      'The side of a popcorn box is made of four equal trapezoids. The box is a regular square truncated pyramid with base sides {0} and {1} and apothem {2}. Find its lateral area.'],
    total: ['A closed box for sweets is a regular square truncated pyramid. The sides of its bases are {0} and {1}. The apothem is {2}. Find the total surface area of the box.',
      'A wooden stand is a regular square truncated pyramid with base sides {0} and {1} and apothem {2}. Aruzhan paints it all over, with both bases. Find the painted area.',
      'A chocolate is a regular square truncated pyramid with base sides {0} and {1} and apothem {2}. The foil covers every face once. Find the area of the foil.']
  },
  'regular-polyhedra': {
    euler: ['Alua made a paper model of a convex polyhedron. She counted {0} corners and {1} edges. How many faces does it have?',
      'A crystal is a convex polyhedron with {0} corners and {1} edges. How many faces does it have?',
      'A dice for a game is a convex polyhedron. It has {0} corners and {1} edges. How many faces can it land on?'],
    edges: ['A dice for a game is a regular {solid}. It has {0} faces, and each face is {a face}. How many edges does it have?',
      'Temirlan builds a regular {solid} from sticks, one stick for every edge. The solid has {0} faces, and each face is {a face}. How many sticks does he need?',
      'A paper box is a regular {solid} with {0} faces. Each face is {a face}. How many edges does the box have?'],
    surface: ['A dice is a regular {solid}. One face has area {0}. Find the whole surface area of the dice.',
      'Ayana makes a regular {solid} from coloured paper. She uses {0} of paper for one face. How much paper is in all the faces?',
      'A lamp is a regular {solid} made of glass. One face has area {0}. Find the area of all the glass.']
  },
  cylinder: {
    lateral: ['A tin can is a cylinder with radius {0} and height {1}. The label goes around the side once. Find the area of the label.',
      'Erasyl paints the side of a drum. The drum is a cylinder with radius {0} and height {1}. Find the painted area.',
      'A cardboard tube is a cylinder without bases. Its radius is {0} and its height is {1}. Find the area of its side.'],
    total: ['A closed tin can is a cylinder with radius {0} and height {1}. How much metal is in its surface?',
      'A candle is a cylinder with radius {0} and height {1}. Find its total surface area.',
      'A round gift box is a closed cylinder with radius {0} and height {1}. The paper covers the side and both bases once. Find the area of the paper.'],
    axial: ['A round cheese is cut in half through its axis. The cut is a rectangle {0} wide and {1} high. Find the total surface area of the whole cheese.',
      'A closed can is a cylinder. Its axial section is a rectangle {0} wide and {1} high. Find the total surface area of the can.',
      'A cylinder candle is cut down through its axis. The cut is a rectangle {0} wide and {1} high. Find the total surface area of the candle before the cut.'],
    height: ['The label on a can has area {0} and goes around the side once. The radius of the can is {1}. How high is the can?',
      'The side of a drum has area {0}. The radius of the drum is {1}. Find its height.',
      'A cardboard tube is made of a sheet with area {0}. The radius of the tube is {1}. How long is the tube?'],
    parallel: ['A log is a cylinder with radius {0} and height {1}. A saw cuts it parallel to the axis, {2} away from it. Find the area of the cut.',
      'A round cheese has radius {0} and height {1}. A knife cuts it straight down, {2} away from the axis. Find the area of the cut.',
      'A candle is a cylinder with radius {0} and height {1}. It is cut parallel to the axis, {2} away from it. Find the area of the section.'],
    yurt: ['A family puts up a yurt. Its wall is a cylinder with diameter {0} and height {1}. How much felt do they need for the wall?',
      'At Nauryz the class decorates a yurt. The wall is a cylinder with diameter {0} and height {1}. Find the area of the wall.',
      'A museum shows a yurt. Its wall is a cylinder with diameter {0} and height {1}. New felt covers the wall once. Find the area of the felt.']
  },
  cone: {
    slant: ['A party hat is a cone with radius {0} and height {1}. Find its generatrix.',
      'An ice cream cone has radius {0} and height {1}. An ant walks along the side from the edge straight to the tip. How long is its path?',
      'A candle is a cone with radius {0} and height {1}. Find the distance from the top to the edge of the base along the side.'],
    lateral: ['A party hat is a cone with radius {0} and generatrix {1}. How much paper is in the hat?',
      'A waffle cone for ice cream has radius {0} and generatrix {1}. Find the area of its side.',
      'The roof of a toy tower is a cone with radius {0} and generatrix {1}. Aisha paints the roof from outside. Find the painted area.'],
    total: ['A wooden cone has radius {0} and height {1}. Beket paints it all over, with the base. Find the painted area.',
      'A candle is a cone with radius {0} and height {1}. Find its total surface area.',
      'A closed gift box is a cone with radius {0} and height {1}. How much cardboard is in its side and base?'],
    angle: ['A party hat is a cone with radius {0} and generatrix {1}. Medina cuts it along the generatrix and opens it flat. Find the angle of the sector.',
      'Daniyar wants to make a paper cone with radius {0} and generatrix {1}. He cuts a sector for the side. What angle should the sector have?',
      'The paper around an ice cream is a cone with radius {0} and generatrix {1}. It is unrolled into a sector. Find the angle of the sector.']
  },
  'truncated-cone': {
    slant: ['A bucket is a truncated cone. The radii of its bases are {0} and {1}. Its height is {2}. Find its generatrix.',
      'A lampshade is a truncated cone with radii {0} and {1} and height {2}. How long is its side line, the generatrix?',
      'A paper cup is a truncated cone. The radii of its bases are {0} and {1}, and the height is {2}. An ant goes up the side by the shortest way. How long is its path?'],
    lateral: ['A lampshade is a truncated cone without bases. Its radii are {0} and {1}, and its generatrix is {2}. How much cloth is in the lampshade?',
      'A picture covers the whole side of a paper cup. The cup is a truncated cone with radii {0} and {1} and generatrix {2}. Find the area of the picture.',
      'Amina paints the side of a flower pot. The pot is a truncated cone with radii {0} and {1} and generatrix {2}. Find the painted area.'],
    total: ['A closed box for sweets is a truncated cone with radii {0} and {1} and height {2}. Find its total surface area.',
      'A wooden stand is a truncated cone with radii {0} and {1} and height {2}. Islam paints it all over, with both bases. Find the painted area.',
      'A chocolate is a truncated cone with radii {0} and {1} and height {2}. The foil covers the side and both bases once. Find the area of the foil.'],
    axial: ['A cake is a truncated cone. The radii of its bases are {0} and {1}, and its height is {2}. A knife cuts it in half through the axis. Find the area of the cut.',
      'A cork is a truncated cone with radii {0} and {1} and height {2}. It is cut through the axis. Find the area of the section.',
      'A candle is a truncated cone with radii {0} and {1} and height {2}. Find the area of its axial section.']
  },
  sphere: {
    area: ['A ball for a game is a sphere with radius {0}. Find the area of its surface.',
      'A Christmas ball is a sphere with radius {0}. Akniet paints it all over. Find the painted area.',
      'A globe is a sphere with radius {0}. Find the area of the map on it.'],
    section: ['An orange is a ball with radius {0}. A knife cuts it {1} from the centre. Find the radius of the round cut.',
      'A glass ball with radius {0} is cut by a plane {1} from its centre. Find the radius of the section.',
      'A wooden ball has radius {0}. A flat cut is made {1} from the centre, so that the ball can stand on a table. Find the radius of the cut.'],
    sectionArea: ['A watermelon is a ball with radius {0}. A knife cuts it {1} from the centre. Find the area of the cut.',
      'A round cheese is a ball with radius {0}. It is cut by a plane {1} from its centre. Find the area of the section.',
      'A wooden ball has radius {0}. A flat cut is made {1} from the centre. Find the area of the cut.'],
    great: ['An orange is a ball. It is cut through the centre, and the area of the cut is {0}. Find the area of the surface of the whole orange.',
      'A glass ball is cut into two equal halves. The flat side of one half is a great circle with area {0}. Find the area of the sphere.',
      'A globe is a sphere. The circle inside its equator is a great circle with area {0}. Find the area of the globe.']
  },
  'volumes-polyhedra': {
    cuboid: ['A small aquarium is a cuboid. Its edges from one corner are {0}, {1} and {2} inside. How much water fits in it?',
      'A box of juice is a cuboid with edges {0}, {1} and {2}. Find its volume.',
      'A bar of soap is a cuboid with edges {0}, {1} and {2}. Find its volume.'],
    prism: ['A chocolate bar is a prism. The area of its base is {0} and its height is {1}. Find the volume of the chocolate.',
      'A glass vase is a prism. Its base has area {0} inside, and its height is {1}. How much water fits in it?',
      'A candle is a prism with base area {0} and height {1}. How much wax is in it?'],
    pyramid: ['A candle is a regular square pyramid with base side {0} and height {1}. How much wax is in it?',
      'A sand castle has a tower. The top of the tower is a regular square pyramid with base side {0} and height {1}. How much sand is in the top?',
      'A box for tea is a regular square pyramid. Its base side is {0} and its height is {1}. Find its volume.'],
    frustum: ['A flower pot is a truncated pyramid. Its bases are squares with sides {0} and {1}, and its height is {2}. How much soil fits in it?',
      'A cake is a truncated pyramid. Its bases are squares with sides {0} and {1}. The height is {2}. Find the volume of the cake.',
      'A mould for ice is a truncated pyramid. Its bases are squares with sides {0} and {1}, and its height is {2}. Find the volume of the ice.'],
    scale: ['Ali has two aquariums. Both are cubes. The edge of the big one is {0} times longer than the edge of the small one. How many times more water fits in the big one?',
      'A shop sells soap cubes. The edge of a large cube is {0} times longer than the edge of a small one. How many times more soap is in a large cube?',
      'Gulnur makes a cube of clay. Then she makes a new cube with an edge {0} times longer. How many times more clay does she need?']
  },
  'volumes-round': {
    cylinder: ['A mug is a cylinder with radius {0} and height {1} inside. How much tea fits in it?',
      'A candle is a cylinder with radius {0} and height {1}. How much wax is in it?',
      'A tin can is a cylinder with radius {0} and height {1}. Find its volume.'],
    cone: ['A waffle cone has radius {0} and height {1}. It is filled with ice cream exactly to the edge. How much ice cream is inside?',
      'Salt makes a small hill in the shape of a cone. Its radius is {0} and its height is {1}. Find the volume of the salt.',
      'A paper cup is a cone with radius {0} and height {1}. How much water fits in it?'],
    frustum: ['A bucket for sand is a truncated cone. The radii of its bases are {0} and {1}, and its height is {2}. How much sand fits in it?',
      'A paper cup is a truncated cone with radii {0} and {1} and height {2}. How much juice fits in it?',
      'A flower pot is a truncated cone with radii {0} and {1} and height {2} inside. How much soil fits in it?'],
    ball: ['A ball of clay has radius {0}. How much clay is in it?',
      'A scoop of ice cream is a ball with radius {0}. Find its volume.',
      'A glass ball has radius {0}. How much glass is in it?'],
    inside: ['A ball is packed in a box. The box is a cylinder, and the ball touches both bases and the side. The volume of the box is {0}. Find the volume of the ball.',
      'A cylinder candle has volume {0}. Bibinur cuts the largest ball out of it. The ball touches both bases and the side of the cylinder. Find the volume of the ball.',
      'A round toy fits exactly in a can: it touches both bases and the side. The can is a cylinder with volume {0}. Find the volume of the toy, which is a ball.']
  }
};

// Real things of each shape. The AI may use only these.
export const OBJECTS = {
  prism: 'pencil box, gift box, paper lantern, glass vase', cuboid: 'shoe box, book, brick, soap, aquarium', pyramid: 'roof of a toy tower, tent, paper gift box', frustum: 'lampshade, flower pot, wooden stand, popcorn box',
  regular: 'dice for a board game, paper model, glass lamp', cylinder: 'tin can, candle, drum, log, round cheese', cone: 'party hat, ice cream cone, traffic cone, roof of a toy tower', coneFrustum: 'bucket, lampshade, paper cup, flower pot', sphere: 'ball, orange, globe, watermelon'
};

// What to do in class after a typical mistake. The key is the name of the mistake in the Answers table.
const NET = 'Give each pair a paper net of the solid. They fold it, unfold it and colour';
const ACTIVITIES = {
  // surfaces of polyhedra
  'Counted one side face': `${NET} the side faces. Then they count the coloured faces and finish the sentence: "One face is …, so all the side faces are …".`,
  'Stopped at the perimeter': 'Put a strip of paper around the box. Its length is the perimeter of the base. Ask: "What is the width of the strip?" Then the students find the area of the strip.',
  'Forgot the bases': `${NET} the side in blue and the bases in red. Before every task they say: "Do we need the red part?"`,
  'Counted one base': 'Put a box or a can on the table. The students see only the top base. Lift it and show the bottom. Then they write "2 ×" before the area of the base.',
  'Found the volume': 'Write on the board: "paper around the box" and "water inside the box". Read five short tasks aloud. The students point to paper (cm²) or water (cm³) before they count.',
  'Found the surface': 'Write on the board: "paper around the box" and "water inside the box". Read five short tasks aloud. The students point to paper (cm²) or water (cm³) before they count.',
  'Divided by one side of the base': 'Open the side of the prism into one long rectangle. Ask the pairs to write the length of each part. They see that the long side is the whole perimeter, not one side of the base.',
  'Counted the corners': 'Give each pair a box. One student puts a finger on a corner, the other moves a finger along an edge. They count both and write two different words: corners and edges.',
  'Counted the faces': 'Give each pair a box. One student touches a face with the whole hand, the other moves a finger along an edge. They count both and write two different words: faces and edges.',
  'Counted three faces of six': 'Look at a box from one corner: only three faces are visible. Turn it around and find three more. The students match the equal faces in pairs and write "2 ×".',
  'Forgot the top and bottom': 'The students write a word on every face of a box: front, back, left, right, top, bottom. Then they tick each word when they count its area.',
  'Added the edges': 'Fill the bottom of a box with 1 cm cubes. First count one row, then one layer, then all the layers. The students explain why we multiply and do not add.',
  'Forgot the square root': 'Make cards: 9, 25, 100, 169. One student reads the square of a length, the other says the length. Then they check the last line of their own solution: is it a length or a square?',
  'Found the diagonal of a face': 'Put a stick on the floor of a box from corner to corner. Then lift one end to the top corner. The students draw both lines and compare: which one uses all three edges?',
  'Counted four faces': 'Roll a cube over the desk. It shows four faces. Then point to the two faces that never touched the desk. The students write the numbers 1 to 6 on the net of the cube.',
  'Counted one face': `${NET} one face, write its area on it and then write the same area on all the equal faces.`,
  'Forgot to divide by 2': 'The students write the formula of the surface with "2 ×" in red. Then they solve it backwards, step by step, and say each step aloud: "First I divide by 2, because equal faces come in pairs."',
  // pyramids
  'Used the whole base side': 'Build a pyramid from sticks. Put one stick for the height and one for the apothem. The students measure the third side of this right triangle: it goes from the centre to the middle of the side, so it is half of the base side.',
  'Added the legs': 'Draw a right triangle with legs 3 cm and 4 cm. The students guess the third side, then measure it. It is 5 cm, not 7 cm. They write the three squares: 9, 16 and 25.',
  'Forgot the ½ of a triangle': 'Cut a paper rectangle along its diagonal. The students see two equal triangles and explain in one sentence where the ½ comes from.',
  'Added the base': 'Put a paper model without a base on your hand. Ask: "Is there paper on the bottom?" The students sort tasks into two groups: only the side, or the side and the base.',
  'Forgot the base': 'Put the model on the desk, then turn it over and show the base. The students make a checklist for the total surface: side, base, sum.',
  'Used the height instead of the apothem': 'Give the pairs a pyramid from sticks. One student shows the height (inside, to the centre). The other shows the apothem (on the face, to the middle of a side). They measure both and compare.',
  'Counted like a prism': 'Put a prism and a pyramid with the same base side by side. The students count the edges of the lower base, the side edges and the upper base. They see what the pyramid does not have.',
  'Counted the corners or faces': 'Build the pyramid from sticks and small balls of clay. The balls are corners, the sticks are edges. The students count them separately and write a table.',
  'Counted only the base': 'The students draw the pyramid from above. They colour the edges of the base in blue and the side edges in red, then add the two numbers.',
  'Did not halve the difference': 'Draw the section of the solid. Put the small base in the middle of the large one. The students see an extra piece on the left and on the right, so they halve the difference.',
  'Forgot the ½ of a trapezoid': 'Cut out two equal trapezoids and put them together, one upside down. They make a parallelogram with base a + b. The students explain why one trapezoid is a half of it.',
  'Used only the lower base': 'Cut out a rectangle as wide as the lower base and put the side face on it. The corners do not fit. The students see that the upper base must be in the formula too.',
  'Added the bases': 'Show a lampshade or a paper tube: it has no top and no bottom. The students sort tasks into two groups: only the side, or the side and the bases.',
  'Forgot the upper base': 'The students colour the net of a truncated pyramid: the lower base in blue, the upper base in red, the side faces in yellow. Then they write one line for each colour.',
  // regular polyhedra
  'Forgot the 2 in Euler’s formula': 'Give the groups a box, a pyramid and a prism. They count corners, edges and faces and fill in a table. In every line corners − edges + faces is 2.',
  'Counted every edge twice': 'Take two paper faces and join them along one side. Two sides become one edge. The students explain why we divide by 2 after we count all the sides.',
  'Multiplied by the corners': 'Throw a dice made of paper. It lands on a face, not on a corner. The students write the area on every face and count the faces.',
  'Multiplied by the edges': 'The students colour the faces of a paper model and mark the edges with a pen. Then they answer: "Where is the paper: on the faces or on the edges?"',
  // round solids
  'Lost the 2 in 2πr': 'Put a thread around a can and measure it. Then measure the radius. The students divide the first number by the second: it is a bit more than 6, not 3. So the circle is 2πr.',
  'Used the diameter as the radius': 'Give each pair a round lid. They draw the diameter in red and the radius in blue and measure both. Before every task they underline the word "radius" or "diameter".',
  'Found the area of the section': 'Cut a clay cylinder in half. One student shows the flat cut, the other shows the outside surface. They say which part the question asks about.',
  'Used the axial section': 'Cut a clay cylinder twice: through the axis and then away from it. The students measure the width of both cuts and see that the second one is narrower.',
  'Used half of the width': 'Draw the base circle with the line of the cut. The right triangle gives only half of the line. The students colour both halves and write "2 ×".',
  'Used the cylinder formula': 'Roll a cone and a cylinder out of paper, then open them. One is a sector, the other is a rectangle. The students write the correct formula on each piece.',
  'Took the whole circle': 'Draw a circle with the radius equal to the generatrix. Cut a sector out of it and roll it into a cone. The students see that the cone uses only a part of the circle.',
  'Used the height instead of the generatrix': 'Take a paper cone. One student holds a pencil inside for the height, the other puts a pencil on the side for the generatrix. They measure both and compare.',
  'Counted two bases': 'Put a cylinder and a cone on the desk. The students touch every base. The cone has a point on top, so it has only one base.',
  'Found the empty part': 'Open a paper hat and put it on a full circle. The students colour the paper part and leave the empty part white. They say which angle the question asks about.',
  'Used 180° instead of 360°': 'Fold a paper circle in half: this is 180°. Open it: this is 360°. The students explain why the full circle goes into the formula of the sector.',
  'Used the large radius': 'Draw the axial section and put the small radius on the large one. The students colour the piece that is left. Only this piece is the leg of the right triangle.',
  'Used only the large radius': 'Compare a paper cup with a cylinder that has the same large base. The cup is narrower at the other end. The students write both radii before they start.',
  'Subtracted the radii': 'Make a table with two lines: "for the generatrix we subtract the radii" and "for the side area we add the radii". The students add one small drawing to each line.',
  'Forgot the small base': 'Put a paper cup on the desk, then turn it over. The students count the circles and write a checklist: side, large base, small base.',
  'Used radii instead of diameters': 'Cut a clay truncated cone through its axis. The students measure the two parallel sides of the cut. They are diameters, so each radius goes in twice.',
  // spheres
  'Found one great circle': 'Peel an orange and draw four circles with its radius on paper. The peel covers all four circles. The students explain where the 4 comes from.',
  'Forgot to square the radius': 'The students draw a square with side r and then write r · r instead of r² in three tasks. After that they go back to the short form.',
  'Subtracted the lengths': 'Draw the section of the ball with the radius, the distance and the radius of the cut. The students mark the right angle and see that it is a triangle, not one line.',
  'Added the squares': 'In the drawing of the ball the students find the longest side of the right triangle. It is the radius of the ball, so they subtract the other square from its square.',
  'Used the radius of the sphere': 'Cut an orange away from its centre. The students compare the round cut with the largest circle of the orange. They measure both radii.',
  'Counted two circles': 'Peel an orange and draw circles with its radius on paper. The peel covers four circles, not two. The students finish the sentence: "The area of a sphere is … great circles".',
  // volumes
  'Took one third, as in a pyramid': 'Take a prism and a pyramid with the same base and height. Fill the pyramid with rice and pour it into the prism three times. The students say which solid needs ⅓.',
  'Counted both bases': 'Build a prism from equal layers of cubes. The students count the cubes in one layer and the number of layers. The top base is only the top of the last layer.',
  'Forgot the ⅓': 'Take two paper models with the same base and height: one with a point and one with a flat top. Fill the first with rice and pour it into the second. It fits three times.',
  'Took ½ instead of ⅓': 'Ask the class to guess how many pyramids or cones of rice fill the box with the same base and height. Then pour and count. It is three, not two.',
  'Used the perimeter of the base': 'Draw a square on squared paper. One student walks around it with a pencil (perimeter), the other counts the small squares inside (area). They say which one covers the bottom of the solid.',
  'Forgot the middle part √(Ss)': 'The students find the volume twice: as the large pyramid minus the small one, and with the formula. If the middle part is missing, the two answers are different.',
  'Took the average of the bases': 'The students find the volume twice: with the average of the bases and as the large solid minus the small one. They compare the answers and see that the average gives too much.',
  'Used the formula of a whole pyramid': 'Cut the top off a clay pyramid. The students show the two bases with their hands. Then they underline two base sides in the task before they choose a formula.',
  'Counted only the length': 'Build a cube with edge 1 from one small cube, then a cube with edge 2. The students count the small cubes: 8, not 2.',
  'Found the change of the area': 'Build a cube with edge 2 from small cubes. The students count the squares on one face (4) and then all the small cubes (8). They say which number is the area and which is the volume.',
  'Found the lateral area': 'Show a can. One student moves a hand over the side (cm²), the other shows how water fills it (cm³). They write the unit first and then choose the formula.',
  'Forgot the middle part Rr': 'The students find the volume twice: as the large cone minus the small one, and with the formula. If the middle part is missing, the two answers are different.',
  'Found the area': 'Write two formulas on the board, one with r² and one with r³. The students match them with cm² and cm³ and say which one is for the paint and which one is for the clay.',
  'Forgot to divide by 3': 'The students put r = 3 into the formula of the ball and write every step on a separate line. The last line is "divide by 3". Then partners check each other.',
  'Forgot the 4': 'The students write the formula of the ball in four colours: 4, π, r³ and ÷ 3. Then they close the notebook and write it again for a partner.',
  'Took one third, as for a cone': 'Draw a cylinder with a ball and a cone inside. Write under them: cylinder 3 parts, ball 2 parts, cone 1 part. The students solve three quick tasks with these parts.',
  'Took a half': 'Draw a cylinder with a ball and a cone inside. Write under them: cylinder 3 parts, ball 2 parts, cone 1 part. The students solve three quick tasks with these parts.'
};
const OTHER = 'Ask two students to write their solutions on the board, one right and one wrong, without names. The class finds the first line that is different. Then play the animated explanation in Practice.';

// The largest length in cm that still looks real, so there is no orange with radius 39 cm.
const LARGEST = [[/\borange\b/i, 6], [/scoop|\bcork\b/i, 6], [/\bmug\b|christmas ball/i, 12], [/a chocolate is|\bsoap\b/i, 12], [/ice cream|waffle|paper cup|stand for a cup/i, 16],
  [/watermelon|round cheese|ball for a game|glass ball|clay/i, 20], [/\bcan\b|candle|pencil box|jewellery|juice|popcorn|\bbook\b|\btea\b|chocolate bar|sweets/i, 30], [/globe|party hat|paper hat|flower pot|\bcake\b|bucket|lampshade|shoe box|lantern|\bvase\b/i, 45]];
function looksReal(story) {
  const most = Math.min(...LARGEST.filter(([thing]) => thing.test(story)).map(([, n]) => n));
  const lengths = [...story.matchAll(/(\d+(?:\.\d+)?) cm(?![²³])/g)].map((m) => Number(m[1]));
  const circle = /(?:area of the cut is|great circle with area) (\d+)π/.exec(story); // the radius of this circle is the root
  if (circle) lengths.push(Math.sqrt(circle[1]));
  return lengths.every((n) => n <= most);
}

const SIZE = /\d+(?:\.\d+)?π?(?: (?:cm|m)[²³]?)?/g;
/** All ready stories for one question. `text` is its usual text. */
export function readyStories(topicId, kind, text) {
  const sizes = text.match(SIZE) || [];
  const word = (re) => text.match(re)?.[1];
  const words = {
    shape: word(/regular (\w+) prism/), 'a shape': word(/does (an? \w+) prism/), solid: word(/regular (\w+) has/),
    'a face': word(/(?:face|pyramid) is (an? \w+)/)
  };
  return (STORIES[topicId]?.[kind] || []).map((s) => s.replace(/\{([^}]+)\}/g, (all, key) => sizes[key] ?? words[key] ?? all)).filter((s) => !s.includes('{') && looksReal(s));
}
export const activityFor = (mistake) => ACTIVITIES[mistake] || OTHER;
export const hasActivity = (mistake) => mistake in ACTIVITIES;
