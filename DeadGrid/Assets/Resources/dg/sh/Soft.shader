Shader "DG/Soft"
{
    Properties { _Add ("Add", Float) = 0 }
    SubShader
    {
        Tags { "RenderPipeline" = "UniversalPipeline" "Queue" = "Transparent" "RenderType" = "Transparent" } Blend SrcAlpha OneMinusSrcAlpha ZWrite Off Cull Off
        Pass
        {
            Tags { "LightMode" = "UniversalForward" }
            HLSLPROGRAM
            #pragma vertex V
            #pragma fragment P
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            struct I { float4 v : POSITION; float2 uv : TEXCOORD0; float4 c : COLOR; }; struct O { float4 cs : SV_POSITION; float2 uv : TEXCOORD0; half4 c : COLOR; };
            O V(I i) { O o; o.cs = TransformObjectToHClip(i.v.xyz); o.uv = i.uv * 2 - 1; o.c = i.c; return o; }
            half4 P(O i) : SV_Target { float a = saturate(1 - dot(i.uv, i.uv)); return half4(i.c.rgb, i.c.a * a * a); }
            ENDHLSL
        }
    }
}
