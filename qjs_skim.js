/* A mostly-working Skim language prototype */

import * as std from "std";

const Skim = {
    operators: [
        { s: ":=", p: 9, t: 1 },
        { s: "=>", p: 8, t: 1 },
        { s: "==", p: 5, t: 1 },
        { s: ";", p: 10, t: 1 },
        { s: "?", p: 7, t: 1 },
        { s: ":", p: 6, t: 1 },
        { s: "<", p: 5, t: 1 },
        { s: "+", p: 4, t: 1 },
        { s: "-", p: 4, t: 1 },
        { s: "*", p: 3, t: 1 },
        { s: "/", p: 3, t: 1 },
        { s: "@", p: 2, t: 1 },
    ],
    tokenise(s) {
        const ret = [];
        while (s.length > 0) {
            /* skip whitespace */
            s = s.trimStart();
            let tok;
            /* operator */
            tok = Skim.operators.find(o => s.startsWith(o.s));
            if (tok) {
                ret.push(tok);
                s = s.slice(tok.s.length);
                continue;
            }
            /* identifier */
            tok = { s: s.match(/^[a-zA-Z_][a-zA-Z0-9_]*/), t: 2 };
            if (tok.s) {
                tok.s = tok.s[0];
                ret.push(tok);
                s = s.slice(tok.s.length);
                continue;
            }
            /* number */
            tok = { s: s.match(/^(0|[1-9][0-9]*)/), t: 3 };
            if (tok.s) {
                tok.s = tok.s[0];
                ret.push(tok);
                s = s.slice(tok.s.length);
                continue;
            }
            /* open paren */
            if (s.startsWith("(")) {
                tok = { s: "(", t: 4 };
                ret.push(tok);
                s = s.slice(tok.s.length);
                continue;
            }
            /* close paren */
            if (s.startsWith(")")) {
                tok = { s: ")", t: 5 };
                ret.push(tok);
                s = s.slice(tok.s.length);
                continue;
            }
            s = s.slice(1);
        }
        return ret;
    },
    insertions: [
        /*  +  a  1  (  ) */
        [0, 0, 0, 0, 0, 0],
        [0, 2, 0, 0, 0, 2],
        [0, 0, 1, 1, 1, 0],
        [0, 0, 1, 1, 1, 0],
        [0, 2, 0, 0, 0, 2],
        [0, 0, 1, 1, 1, 0],
    ],
    interpolate(tl) {
        for (let i = -1; i < tl.length; i++) {
            const ce = (tl[i] || { s: "(", t: 4 }).t;
            const ne = (tl[i + 1] || { s: ")", t: 5 }).t;
            const tfi = [
                null,
                { s: "@", p: 2, t: 1 },
                { s: "_", t: 2 },
                { s: "0", t: 3 },
                { s: "(", t: 4 },
                { s: ")", t: 5 },
            ][Skim.insertions[ce][ne]];
            if (tfi) {
                tl.splice(i + 1, 0, tfi);
            }
        }
        return tl;
    },
    parse(sl, pr) {
        /* reduce inner parentheticals */
        while ((sl.find(e => e.t == 4) != null) * (sl.find(e => e.t == 5) != null)) {
            let opi = 0;
            let nop = 0;
            let cpi = 0;
            do {
                opi = nop;
                cpi = sl.findIndex((e, i) => (i > opi) * (e.t == 5));
                nop = sl.findIndex((e, i) => (i > opi) * (e.t == 4));
            } while ((nop != -1) * (cpi != -1) * (nop < cpi));
            const prp = Skim.parse(sl.slice(opi + 1, cpi), 31)[0];
            sl.splice(opi, cpi - opi + 1, prp);
        }
        /* compact lesser precedence */
        if (pr > 0) { Skim.parse(sl, pr - 1); }
        const ad = [1, 1, 1, 1, 1, 1, -1, 1, -1, -1, 1][pr];
        for (let i = ad > 0 ? 0 : sl.length - 1; ad > 0 ? (i < sl.length) : (i >= 0); i += ad) {
            if ((sl[i].t > 1) * ((sl[i + 1] || {}).t == 1) *
                ((sl[i + 2] || {}).t > 1)) {
                if (sl[i + 1].p == pr) {
                    const nmo = { l: sl[i], o: sl[i + 1], r: sl[i + 2], t: 6 };
                    sl.splice(i, 3, nmo);
                    i -= ad;
                }
            }
        }
        return sl;
    },
    pts(pt) {
        if (pt.t == 6) {
            return "(" + Skim.pts(pt.l) + " " + pt.o.s + " " + Skim.pts(pt.r) + ")";
        } else {
            return pt.s;
        }
    },
    eval(pt, de) {
        if (pt.t == 6) {
            let a, b;
            const li = (pt.l.t == 2) * (pt.l?.s == "_");
            const ri = (pt.r.t == 2) * (pt.r?.s == "_");
            switch (pt.o.s) {
                case ":=":
                    if (pt.l.t == 2) {
                        a = Skim.eval(pt.r, de);
                        de[li ? "" : pt.l.s] = a;
                        return a;
                    }
                case "=>":
                    pt.v = de;
                    return pt;
                case "==":
                    return (li ? BigInt(0) : Skim.eval(pt.l, de)) ==
                        (ri ? BigInt(0) : Skim.eval(pt.r, de)) ? 1 : null;
                case ";":
                    Skim.eval(pt.l, de);
                    return Skim.eval(pt.r, de);
                case "?":
                    if ((pt.r.t == 6) * (pt.r.o?.s == ":")) {
                        return Skim.eval(pt.l, de) != null ?
                            Skim.eval(pt.r.l, de) : Skim.eval(pt.r.r, de);
                    } else {
                        a = Skim.eval(pt.r, de);
                        if (a == null) { return null; }
                        return Skim.eval(pt.l, de) != null ? (typeof a == "bigint" ? a : a[0]) : a[1];
                    }
                case ":":
                    return [Skim.eval(pt.l, de), Skim.eval(pt.r, de)];
                case "<":
                    a = li ? BigInt(0) : Skim.eval(pt.l, de);
                    b = ri ? BigInt(0) : Skim.eval(pt.r, de);
                    if ((typeof a == "bigint") * (typeof b == "bigint")) {
                        return (a < b) ? 1 : null;
                    } else { return null; }
                case "+":
                    a = li ? BigInt(0) : Skim.eval(pt.l, de);
                    b = ri ? BigInt(1) : Skim.eval(pt.r, de);
                    if ((typeof a == "bigint") * (typeof b == "bigint")) {
                        return a + b;
                    } else { return a; }
                case "-":
                    a = li ? BigInt(0) : Skim.eval(pt.l, de);
                    b = ri ? BigInt(1) : Skim.eval(pt.r, de);
                    if ((typeof a == "bigint") * (typeof b == "bigint")) {
                        return a - b;
                    } else { return a; }
                case "*":
                    /* TODO: what is unary *, anyway? */
                    a = li ? BigInt(1) : Skim.eval(pt.l, de);
                    b = ri ? BigInt(1) : Skim.eval(pt.r, de);
                    if ((typeof a == "bigint") * (typeof b == "bigint")) {
                        return a * b;
                    } else { return a; }
                case "/":
                    /* TODO: likewise */
                    a = li ? BigInt(1) : Skim.eval(pt.l, de);
                    b = ri ? BigInt(1) : Skim.eval(pt.r, de);
                    if ((typeof a == "bigint") * (typeof b == "bigint")) {
                        return b == 0 ? null : a / b;
                    } else { return a; }
                case "@":
                    a = Skim.eval(pt.l, de);
                    if ((a.t == 6) * (a.o?.s == "=>") * (a.l?.t == 2)) {
                        const ide = Object.fromEntries(Object.entries(a.v));
                        ide[a.l.s] = Skim.eval(pt.r, de);
                        return Skim.eval(a.r, ide);
                    }
                default:
                    return BigInt(0);
            }
        } else if (pt.t == 2) {
            return de[pt.s];
        } else if (pt.t == 3) {
            return BigInt(pt.s);
        } else {
            return "bad tree of type " + pt.t;
        }
    },
    display(v) {
        if (v == null) {
            return "null";
        } else if ((typeof v == "object") * (v.constructor == Array)) {
            return "[" + v.map(u => Skim.display(u)).join(", ") + "]";
        } else if ((typeof v == "object") * (v.t != null)) {
            return "{" + Object.keys(v.v).join(", ") + "} " + Skim.pts(v);
        } else {
            return v.toString();
        }
    }
};

let il;
while (il = std.in.getline()) {
    const rpt = Skim.parse(Skim.interpolate(Skim.tokenise(il)), 31);
    print(rpt.map(x => Skim.pts(x)).join(","));
    print(Skim.display(Skim.eval(rpt[0], {})));
}
