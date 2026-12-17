( self.MODULES ??= {} )[ 'pieces' ] = ( () => {
/**
 * Les pièces d'un livre aux angles arrondis. Leur maison : SEA, outils/3DWEB/livre/pieces.js ; le Coran en 3D de Dinislam (livre3d.js) en sert
 * la même copie (livre.mjs le vérifie).
 *
 * - plaque( l, e, h, r ) : un plat de couverture, posé au milieu de son repère (l en x, e en y, h en z), ses angles du côté x > 0 arrondis
 *   (x < 0 : la reliure, droite). Ses faces, dans l'ordre des matières : les chants, le dessus, le dessous ; leurs images comme sur une BoxGeometry ;
 * - colonnes( large, r, n ) : les n + 1 distances à la reliure où couper une page, resserrées dans l'arrondi ;
 * - rentre( s, large, r ) : ce que le bord haut (ou bas) d'une page rentre à la distance s de la reliure, dans l'arrondi.
 */

const PAS = 9;                                             // les divisions d'un angle

const rentre = ( s, large, r ) => {
	const d = Math.max( 0, s - ( large - r ) );
	return r - Math.sqrt( Math.max( 0, r * r - d * d ) );
};

const colonnes = ( large, r, n ) => Array.from( { length: n + 1 }, ( _, i ) => {
	const k = i - ( n - PAS );
	return k <= 0 ? ( large - r ) * i / ( n - PAS ) : large - r + r * Math.sin( k / PAS * Math.PI / 2 );
} );

const plaque = ( l, e, h, r ) => {
	const tour = [ [ -l / 2, -h / 2 ] ];                       // le contour vu d'en haut (x, z), de la reliure au bord, et retour
	[ -1, 1 ].forEach( ( sens ) => {
		for ( let k = 0; k <= PAS; k++ ) {
			const a = ( sens < 0 ? k : PAS - k ) / PAS * Math.PI / 2;
			tour.push( [ l / 2 - r + r * Math.sin( a ), sens * ( h / 2 - r + r * Math.cos( a ) ) ] );
		}
	} );
	tour.push( [ -l / 2, h / 2 ] );
	const n = tour.length;
	const [ places, uvs, normales, faces ] = [ [], [], [], [] ];
	const g = new THREE.BufferGeometry();
	for ( let i = 0; i < n; i++ ) {                           // les chants
		const [ [ x1, z1 ], [ x2, z2 ] ] = [ tour[ i ], tour[ ( i + 1 ) % n ] ];
		const long = Math.hypot( x2 - x1, z2 - z1 ) || 1;
		const b = places.length / 3;
		[ [ x1, z1, 0 ], [ x2, z2, 1 ] ].forEach( ( [ x, z, u ] ) => [ -e / 2, e / 2 ].forEach( ( y, v ) => {
			places.push( x, y, z );
			uvs.push( u, v );
			normales.push( ( z2 - z1 ) / long, 0, -( x2 - x1 ) / long );
		} ) );
		faces.push( b, b + 1, b + 2, b + 1, b + 3, b + 2 );
	}
	g.addGroup( 0, faces.length, 0 );
	[ 1, -1 ].forEach( ( sens, m ) => {                       // le dessus, puis le dessous : un éventail depuis le milieu
		const debut = faces.length;
		const b = places.length / 3;
		[ [ 0, 0 ], ...tour ].forEach( ( [ x, z ] ) => {
			places.push( x, sens * e / 2, z );
			uvs.push( x / l + .5, .5 - sens * z / h );
			normales.push( 0, sens, 0 );
		} );
		for ( let i = 0; i < n; i++ ) {
			const [ p, q ] = [ b + 1 + i, b + 1 + ( i + 1 ) % n ];
			faces.push( ...( sens > 0 ? [ b, q, p ] : [ b, p, q ] ) );
		}
		g.addGroup( debut, faces.length - debut, m + 1 );
	} );
	g.setAttribute( 'position', new THREE.Float32BufferAttribute( places, 3 ) );
	g.setAttribute( 'normal', new THREE.Float32BufferAttribute( normales, 3 ) );
	g.setAttribute( 'uv', new THREE.Float32BufferAttribute( uvs, 2 ) );
	g.setIndex( faces );
	return g;
};

return { rentre, colonnes, plaque };
} )();
