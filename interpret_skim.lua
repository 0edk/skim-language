local OPERATORS = {
    function(pt, vars) end,
    function(pt, vars)
        local iv = interpret(pt.r, vars)
        if pt.l.t == 15 then
            vars[pt.l.s] = iv or ""
        end
        return iv
    end,
    function(pt, vars)
        pt.v = vars
        return pt
    end,
    function(pt, vars)
        if (interpret(pt.l, vars) or 0) == (interpret(pt.r, vars) or 0) then
            return 1
        end
    end,
    function(pt, vars)
        interpret(pt.l, vars)
        return interpret(pt.r, vars)
    end,
    function(pt, vars)
        local tv = interpret(pt.l, vars)
        if pt.r.o and pt.r.o.t == 7 then
            if tv then
                return interpret(pt.r.l, vars)
            else
                return interpret(pt.r.r, vars)
            end
        else
            local br = interpret(pt.r, vars)
            if type(br) ~= "table" then br = { br, nil } end
            if tv then
                return br[1]
            else
                return br[2]
            end
        end
    end,
    function(pt, vars) return { interpret(pt.l, vars), interpret(pt.r, vars) } end,
    function(pt, vars)
        if (interpret(pt.l, vars) or 0) < (interpret(pt.r, vars) or 0) then
            return 1
        end
    end,
    function(pt, vars) return (interpret(pt.l, vars) or 0) + (interpret(pt.r, vars) or 1) end,
    function(pt, vars) return (interpret(pt.l, vars) or 0) - (interpret(pt.r, vars) or 1) end,
    function(pt, vars) return interpret(pt.l, vars) * interpret(pt.r, vars) end,
    function(pt, vars) return interpret(pt.l, vars) // interpret(pt.r, vars) end,
    function(pt, vars)
        local fn = interpret(pt.l, vars)
        if fn.o and fn.l.t == 15 then
            local nv = {}
            for k, v in pairs(vars) do nv[k] = v end
            for k, v in pairs(fn.v or {}) do nv[k] = v end
            nv[fn.l.s] = interpret(pt.r, vars) or ""
            local rv = interpret(fn.r, nv)
            return rv
        end
    end,
}

function interpret(pt, vars)
    if not vars then
        vars = {}
    end
    if pt.o then
        return OPERATORS[pt.o.t](pt, vars)
    elseif pt.t == 14 then
        return tonumber(pt.s)
    elseif pt.t == 15 then
        local v = vars[pt.s]
        if v == "" then v = nil end
        return v
    end
end

return interpret
