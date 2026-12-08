---
title: Platform engineering, continued
date: 2026-12-08 14:22:00
summary: "Four years ago I argued DevOps teams should become platform teams. I was right. What I missed is that a good chunk of the platform team's customers would be AI agents."
tags: 
  - devops
  - engineering
---

Almost exactly four years ago I wrote about my [predictions for the future of DevOps](https://mijndertstuij.nl/posts/stop-doing-devops-teams/) and how it would evolve into platform engineering. I said I'd come back to this topic so here we are. 

At the time I wasn't entirely sure I would be right, but I was confident enough to put it out there. Now, four years later, my job title is that of Lead Platform Engineer and LinkedIn is filled with people who have platform engineering in their job title as well. So I guess I was right? 

But I also missed something big.

I think the core of my argument still holds: DevOps teams are not the right solution for scaling a company. The operations team should serve the developers with building blocks which empower them to build applications and infrastructure themselves, rather than needing to rely on the operations team for every little thing. The operations team provides a service, the developers are the customers. 

What I didn't, and probably couldn't, see coming though was just how much AI would change things for the platform team. A good chunk of a platform team isn't human anymore – we now have agents scaffolding Terraform code, generating Helm charts, and even fixing problems without a human ever being involved. In 2022 I said the developers are the customers. Today a growing share of those customers are agents.

An agent can only work with the information it has though, so the job of the platform team has shifted from being the builders of the infrastructure to being the curators of the context around it. The adage _"if it's not in code it doesn't exist"_ is more true than ever. But instead of humans reading back said code, the purpose is to provide agents with the information they need to deliver whatever they're asked to deliver. 

It's the platform team's job to ensure all information is available in standardized formats, and that the agents have access to it. A good example of this is [OpenTelemetry](https://opentelemetry.io/), which gives every service the same standardized way to emit traces, metrics and logs, so an agent can read them without knowing which tool produced them.

The work of a platform engineer has also shifted from building infrastructure (servers, storage, networking) to building the AI platform: model access, API keys, routing between providers, rate limits, logging, billing. In an ever-growing organization, the platform team is responsible for providing the AI infrastructure for the developers to use and build on top of.

None of this is devoid of risk. An agent with stale or wrong context will confidently give incorrect output, and it will do it faster than any human could. Someone still has to review what the agents produce, and the bottleneck has moved from writing the code to reviewing it.

Writing code is cheap nowadays and reviewing it isn't, so the guardrails, policy as code, and good defaults have to catch what a human reviewer won't. This is where an AI gateway like [LiteLLM](https://www.litellm.ai/) comes in: a single place to connect to different providers, with centralized guardrails and context for all AI agents. Same kind of building block, different purpose.

Before long, a platform team will be judged on how well they enable agents to use the platform, the data and the context within a company. As ever, I could still be wrong. Let's revisit this topic in another few years and see how things have changed then.